export function buildShip(THREE, options = {}) {
  const { Vector3, Group, Mesh } = THREE;
  const pieces = [];
  const red = new THREE.MeshStandardMaterial({ color: '#c74b44', roughness: .69, side: THREE.DoubleSide });
  const white = new THREE.MeshStandardMaterial({ color: '#e8e6d9', roughness: .79, side: THREE.DoubleSide });
  const blue = new THREE.MeshStandardMaterial({ color: '#628fa4', metalness: .3, roughness: .41, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: '#c6a96f', metalness: .67, roughness: .36 });
  const grip = new THREE.MeshStandardMaterial({ color: '#364950', roughness: .94 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#add5de', roughness: .13, metalness: 0, transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false });
  let glazingOn = options.glazing !== false;
  const panelDepth = .035;
  const fuselageRadius = 1.10;
  const fin = {
    rootChord: .60, tipChord: .30, span: options.finSpan === .45 ? .45 : .70, rootGap: .050, skin: .002,
    tabWidth: .10, tabLength: .10, tabStarts: [.10, .40], mountingHeight: .55, tipGap: 0, tabsPerFin: 4,
  };
  const rootHalfSpacing = (fin.rootGap + fin.skin) / 2;
  const tape = new THREE.MeshStandardMaterial({ color: '#c6a671', roughness: .83, side: THREE.DoubleSide });
  const redTape = new THREE.MeshStandardMaterial({ color: '#aa3c37', roughness: .77, side: THREE.DoubleSide });
  const v = (x, y, z) => new Vector3(x, y, z);
  function roundedRect(x, y, width, height, radius) {
    const s = new THREE.Shape();
    s.moveTo(x + radius, y);
    s.lineTo(x + width - radius, y);
    s.quadraticCurveTo(x + width, y, x + width, y + radius);
    s.lineTo(x + width, y + height - radius);
    s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    s.lineTo(x + radius, y + height);
    s.quadraticCurveTo(x, y + height, x, y + height - radius);
    s.lineTo(x, y + radius);
    s.quadraticCurveTo(x, y, x + radius, y);
    return s;
  }
  function circle(x, y, radius) {
    const shape = new THREE.Shape();
    shape.absarc(x, y, radius, 0, Math.PI * 2);
    return shape;
  }
  function add(piece, geometry, material, type = 'frames', parent = piece.group) {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.pieceId = piece.id;
    mesh.userData.surface = type;
    if (type === 'frames') {
      mesh.userData.role = material === grip ? 'carrier-grip' : material === blue ? 'trim' : 'structure';
    }
    parent.add(mesh);
    piece[type].push(mesh);
    return mesh;
  }
  function tube(piece, points, radius = .009, material = metal, closed = false) {
    const curvePoints = closed && points[0].distanceToSquared(points[points.length - 1]) < 1e-12
      ? points.slice(0, -1) : points;
    const path = new THREE.CatmullRomCurve3(curvePoints, closed, 'centripetal');
    const mesh = add(piece, new THREE.TubeGeometry(path, Math.max(points.length * 4, 20), radius, 8, closed), material);
    mesh.userData.lengthM = path.getLength();
    mesh.userData.outerDiameterM = radius * 2;
    return mesh;
  }
  function bar(piece, a, b, radius = .009, material = metal) {
    const delta = b.clone().sub(a);
    const mesh = add(piece, new THREE.CylinderGeometry(radius, radius, delta.length(), 10), material);
    mesh.userData.lengthM = delta.length();
    mesh.userData.outerDiameterM = radius * 2;
    mesh.position.copy(a).addScaledVector(delta, .5);
    mesh.quaternion.setFromUnitVectors(v(0, 1, 0), delta.normalize());
    return mesh;
  }
  function sampleBoundary(shape, step = .025) {
    const coarse = shape.getPoints(32);
    const points = [];
    for (let i = 0; i < coarse.length - 1; i++) {
      const a = coarse[i], b = coarse[i + 1];
      const count = Math.max(1, Math.ceil(a.distanceTo(b) / step));
      for (let k = 0; k < count; k++) points.push(a.clone().lerp(b, k / count));
    }
    points.push(coarse[coarse.length - 1].clone());
    return points;
  }
  function subdividedSurface(shape, map) {
    const source = new THREE.ShapeGeometry(shape, 24);
    const positions = source.attributes.position;
    const vertices = Array.from({ length: positions.count }, (_, i) =>
      new THREE.Vector2(positions.getX(i), positions.getY(i)));
    let indices = Array.from(source.index.array);
    const maximumEdge = .05;
    for (let pass = 0; pass < 10; pass++) {
      const midpoints = new Map();
      const edgeKey = (a, b) => a < b ? a + '/' + b : b + '/' + a;
      for (let i = 0; i < indices.length; i += 3) {
        const tri = indices.slice(i, i + 3);
        for (let j = 0; j < 3; j++) {
          const a = tri[j], b = tri[(j + 1) % 3], key = edgeKey(a, b);
          if (!midpoints.has(key) && vertices[a].distanceToSquared(vertices[b]) > maximumEdge ** 2) {
            midpoints.set(key, vertices.length);
            vertices.push(vertices[a].clone().lerp(vertices[b], .5));
          }
        }
      }
      if (!midpoints.size) break;
      const next = [];
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, d] = indices.slice(i, i + 3);
        const ab = midpoints.get(edgeKey(a, b));
        const bd = midpoints.get(edgeKey(b, d));
        const da = midpoints.get(edgeKey(d, a));
        const splits = Number(ab !== undefined) + Number(bd !== undefined) + Number(da !== undefined);
        if (splits === 0) next.push(a, b, d);
        else if (splits === 3) next.push(a, ab, da, ab, b, bd, da, bd, d, ab, bd, da);
        else if (splits === 1) {
          if (ab !== undefined) next.push(a, ab, d, ab, b, d);
          else if (bd !== undefined) next.push(b, bd, a, bd, d, a);
          else next.push(d, da, b, da, a, b);
        } else if (da === undefined) next.push(b, bd, ab, a, ab, d, ab, bd, d);
        else if (ab === undefined) next.push(d, da, bd, b, bd, a, bd, da, a);
        else next.push(a, ab, da, d, da, b, da, ab, b);
      }
      indices = next;
    }
    source.dispose();
    const mapped = [];
    for (const point of vertices) {
      const p = map(point.x, point.y);
      mapped.push(p.x, p.y, p.z);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(mapped, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  function surface(piece, shape, map, material, type = 'skins') {
    return add(piece, subdividedSurface(shape, map), material, type);
  }
  function strip(piece, points, mapA, mapB, material, type = 'skins') {
    const vertices = [], indices = [];
    for (const p of points) {
      for (const map of [mapA, mapB]) {
        const q = map(p.x, p.y);
        vertices.push(q.x, q.y, q.z);
      }
    }
    for (let i = 0; i < points.length - 1; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return add(piece, geo, material, type);
  }
  function newPiece(id, name, position, dimensions, description, centerY) {
    const group = new Group();
    group.name = name;
    group.userData.pieceId = id;
    const piece = { id, name, group, skins: [], frames: [], glazing: [], dimensions, description,
      home: { position, rotation: [0, 0, 0] }, centerY };
    pieces.push(piece);
    return piece;
  }
  function shellPanel(piece, outer, hole, mapping, depth, material, tabSlots = false) {
    const perforated = outer.clone();
    if (hole) perforated.holes.push(new THREE.Path(hole.getPoints(36)));
    const front = (x, y) => mapping(x, y, depth / 2);
    const back = (x, y) => mapping(x, y, -depth / 2);
    function cutSkinSlots(z) {
      if (!tabSlots) return perforated;
      const skinShape = perforated.clone();
      const radius = fuselageRadius - depth / 2 + z;
      // Keep both openings level in world coordinates despite the curved skin.
      const flattenY = y => fin.mountingHeight + y * fuselageRadius / radius;
      for (const face of [-1, 1]) {
        for (const offset of fin.tabStarts) {
          const x = offset - fin.rootChord / 2;
          const lo = flattenY(face * rootHalfSpacing - .0015);
          const hi = flattenY(face * rootHalfSpacing + .0015);
          const slot = new THREE.Path();
          slot.moveTo(x - .001, lo);
          slot.lineTo(x - .001, hi);
          slot.lineTo(x + fin.tabWidth + .001, hi);
          slot.lineTo(x + fin.tabWidth + .001, lo);
          slot.closePath();
          skinShape.holes.push(slot);
        }
      }
      return skinShape;
    }
    const exterior = surface(piece, cutSkinSlots(depth / 2), front, material);
    exterior.userData.paintZone = tabSlots ? 'cola' : piece.windowDoor ? 'ventanas' : 'orejas';
    surface(piece, cutSkinSlots(-depth / 2), back, material);
    const rim = sampleBoundary(outer);
    strip(piece, rim, front, back, material);
    {
      const center = rim.reduce((sum, p) => sum.add(p), new THREE.Vector2()).divideScalar(rim.length);
      const inset = rim.map(p => {
        const delta = p.clone().sub(center);
        return p.clone().addScaledVector(delta.normalize(), -.014);
      });
      tube(piece, inset.map(p => mapping(p.x, p.y, 0)), .008, metal, true);
      if (hole) {
        const aperture = sampleBoundary(hole, .018);
        strip(piece, aperture, front, back, white);
        for (const z of [-depth / 2 + .006, depth / 2 - .006]) {
          tube(piece, aperture.map(p => mapping(p.x, p.y, z)), .006, blue, true);
        }
        tube(piece, aperture.map(p => mapping(p.x, p.y, 0)), .007, metal, true);
      }
    }
    if (hole) {
      const mesh = surface(piece, hole, (x, y) => mapping(x, y, 0), glass, 'glazing');
      mesh.visible = glazingOn;
    }
  }
  function doorHandles(piece, mapping, sign) {
    // A shield support keeps the panel beside the carrier, who faces -X.
    // The forearm rests in an open cuff; a releasable strap closes over it.
    const handY = piece.windowDoor ? .10 : .15;
    const innerSkinZ = mapping(0, .60, -panelDepth / 2).z;
    const armZ = innerSkinZ - sign * .16;
    const bodyZ = innerSkinZ - sign * .32;
    const gripX = -.20;
    const cuffX = .035;
    const cuffLift = piece.windowDoor ? .030 : 0;
    const cuffTilt = piece.windowDoor ? THREE.MathUtils.degToRad(10) : 0;
    const cuffRotation = new THREE.Quaternion().setFromAxisAngle(v(0, 0, 1), cuffTilt);
    const cuffCenter = v(cuffX, handY + cuffLift, armZ);
    const cuffPoint = (x, y, z) => v(x, y, z).applyQuaternion(cuffRotation).add(cuffCenter);
    const supportLengths = [];
    function support(a, b) {
      const mesh = bar(piece, a, b, .010);
      mesh.userData.component = 'carrier-support';
      mesh.userData.proposedTubeWallM = .001;
      supportLengths.push(mesh.userData.lengthM);
    }
    for (const x of [gripX, cuffX]) {
      // Both nodes land on the real lower cross member, below the aperture.
      const anchor = mapping(x, .37, 0);
      const elbow = v(x, anchor.y, armZ);
      const top = x === cuffX ? cuffPoint(0, -.065, 0) : v(x, handY - .065, armZ);
      support(anchor, elbow);
      support(elbow, top);
      support(anchor, top);
    }
    const primary = add(piece, new THREE.CapsuleGeometry(.016, .088, 4, 10), grip);
    primary.position.set(gripX, handY, armZ);
    Object.assign(primary.userData, {
      component: 'shield-hand-grip', lengthM: .12, outerDiameterM: .032,
      coreOuterDiameterM: .020, proposedTubeWallM: .001,
    });
    // A real bent plate under the padding, not a large structural arm loop.
    function halfRing(outerRadius, innerRadius, width, upper, material) {
      const shape = new THREE.Shape();
      const a = upper ? 0 : Math.PI, b = a + Math.PI;
      shape.absarc(0, 0, outerRadius, a, b, false);
      shape.lineTo(innerRadius * Math.cos(b), innerRadius * Math.sin(b));
      shape.absarc(0, 0, innerRadius, b, a, true);
      shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 24, steps: 1 });
      const mesh = add(piece, geometry, material);
      mesh.rotation.y = Math.PI / 2;
      mesh.quaternion.premultiply(cuffRotation);
      mesh.position.copy(cuffPoint(-width / 2, 0, 0));
      return mesh;
    }
    const cuff = halfRing(.065, .063, .070, false, metal);
    Object.assign(cuff.userData, {
      component: 'forearm-cuff', profile: 'flat',
      lengthM: Math.PI * .064, sectionAreaM2: .070 * .002,
    });
    const pad = halfRing(.063, .053, .070, false, grip);
    Object.assign(pad.userData, { role: 'padding', component: 'forearm-cuff-padding', materialClass: 'foam' });
    const strapMaterial = new THREE.MeshStandardMaterial({ color: '#846c50', roughness: .94, side: THREE.DoubleSide });
    const strap = halfRing(.058, .055, .050, true, strapMaterial);
    Object.assign(strap.userData, {
      role: 'trim', component: 'releasable-cuff-strap', materialClass: 'webbing',
      widthM: .050, lengthM: Math.PI * .0565,
    });
    const buckle = add(piece, new THREE.BoxGeometry(.056, .016, .026), blue);
    buckle.position.copy(cuffPoint(0, .060, -sign * .022));
    buckle.quaternion.copy(cuffRotation);
    Object.assign(buckle.userData, { role: 'trim', component: 'cuff-release-buckle', materialClass: 'buckle' });
    const releaseMaterial = new THREE.MeshStandardMaterial({ color: '#d8774d', roughness: .8 });
    const release = add(piece, new THREE.BoxGeometry(.045, .007, .042), releaseMaterial);
    release.position.copy(cuffPoint(0, .071, -sign * .046));
    release.quaternion.copy(cuffRotation);
    Object.assign(release.userData, { role: 'trim', component: 'cuff-release-tab', materialClass: 'webbing' });
    // Small padded rear rest can be taken with the opposite hand temporarily.
    const rearCenter = v(cuffX + .11, handY - .11, armZ + sign * .06);
    for (const z of [-.060, .060]) {
      support(cuffPoint(.035, -.040, z), rearCenter.clone().add(v(0, 0, z)));
    }
    const rear = bar(piece, rearCenter.clone().add(v(0, 0, -.060)), rearCenter.clone().add(v(0, 0, .060)), .016, grip);
    Object.assign(rear.userData, {
      component: 'rear-cuff-grip', coreOuterDiameterM: .020, proposedTubeWallM: .001,
    });
    const carryingArm = sign < 0 ? 'R' : 'L';
    const hand = [gripX, handY, armZ];
    const freeHand = [.13, -.18, bodyZ - sign * .18];
    const shieldHands = carryingArm === 'L' ? [hand, freeHand] : [freeHand, hand];
    const twoHands = carryingArm === 'L' ? [hand, rearCenter.toArray()] : [rearCenter.toArray(), hand];
    piece.handleLengths = [.12, .12];
    piece.carrier = {
      position: [.10, -piece.home.position[1], bodyZ],
      facing: [-1, 0, 0],
      carryingArm, supportArm: carryingArm,
      hands: shieldHands,
      shieldHands,
      twoHandPositions: twoHands,
      handPosition: hand,
      freeHand,
      cuffPosition: cuffCenter.toArray(),
      cuffAxis: v(1, 0, 0).applyQuaternion(cuffRotation).toArray(),
      cuffInclinationRad: cuffTilt,
      cuffLiftM: cuffLift,
      cuffHeightWorldM: piece.home.position[1] + cuffCenter.y,
      rearGripPosition: rearCenter.toArray(),
      gripAxis: [0, 1, 0], rearGripAxis: [0, 0, 1],
      referenceHeightM: 1.70,
      gripHeightLocalM: handY,
      gripHeightWorldM: piece.home.position[1] + handY,
      gripLengthM: .12,
      gripOuterDiameterM: .032,
      cuffInnerDiameterM: .106,
      cuffWidthM: .070,
      cuffToHandDistanceM: Math.hypot(cuffX - gripX, cuffLift),
      minimumFingerClearanceM: .070,
      supportTubeLengthsM: supportLengths,
      loadPath: 'Puño y brazalete a dos nudos del travesaño inferior del bastidor; la piel no recibe el agarre.',
      status: 'Prototipo de escudo con brazalete abierto, correa liberable y mano contraria libre; apoyo opcional sobre el respaldo. Ajustar a cada intérprete y ensayar antes de fabricar. No certifica resistencia.',
    };
  }
  const nose = newPiece('nariz', 'Nariz y dos orejas', [-1.15, 1.36, 0],
    { largo: 1.70, alto: .90, ancho: 1.00, oreja: .70, espesorOreja: panelDepth },
    'Dos orejas curvas de 3,5 cm de espesor, sin ventanas. La base del cono lleva dos manijas interiores a las 3 y las 9. Una sola platina une los dos extremos inferiores del aro. Ancho de 1 m propuesto.', .50);
  // The opening is centred at local y = z = 0. Its final hoop is set back
  // 20 mm from the textile edge, leaving room for the width of the plate.
  const hoopStation = .98, archHalfAngle = .74 * Math.PI;
  const handleLength = .18, handleDiameter = .034, handOffset = .32;
  const sectors = 44, rings = 30;
  const pts = [], indices = [];
  function nosePoint(t, a) {
    const r = .5 * Math.pow(Math.sin(Math.PI * .5 * t), .82);
    return v(-.85 + t, r * Math.cos(a), r * Math.sin(a));
  }
  function innerNosePoint(t, a) {
    const point = nosePoint(t, a);
    const radius = Math.hypot(point.y, point.z);
    const inset = Math.max(0, radius - .035) / radius;
    point.y *= inset;
    point.z *= inset;
    return point;
  }
  for (let j = 0; j <= rings; j++) {
    for (let k = 0; k <= sectors; k++) {
      const p = nosePoint(j / rings, (2 * k / sectors - 1) * archHalfAngle);
      pts.push(p.x, p.y, p.z);
    }
  }
  for (let j = 0; j < rings; j++) for (let k = 0; k < sectors; k++) {
    const a = j * (sectors + 1) + k;
    indices.push(a, a + sectors + 1, a + 1, a + 1, a + sectors + 1, a + sectors + 2);
  }
  const cone = new THREE.BufferGeometry();
  cone.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  cone.setIndex(indices);
  cone.computeVertexNormals();
  const fabric = add(nose, cone, red, 'skins');
  Object.assign(fabric.userData, { materialClass: 'ripstop', paintZone: 'nariz' });
  for (const t of [.27, .57, hoopStation]) {
    const hoop = tube(nose, Array.from({ length: 37 }, (_, k) => innerNosePoint(t, (2 * k / 36 - 1) * archHalfAngle)), .010);
    if (t === hoopStation) hoop.userData.component = 'nose-base-hoop';
  }
  for (const a of [-.65, -.34, .34, .65]) {
    tube(nose, Array.from({ length: 21 }, (_, j) => innerNosePoint(.04 + (hoopStation - .04) * j / 20, a * Math.PI)), .008);
  }
  const hoopEnd = innerNosePoint(hoopStation, archHalfAngle);
  const hoopRadius = Math.hypot(hoopEnd.y, hoopEnd.z);
  const plate = { lengthM: 2 * hoopEnd.z, widthM: .040, thicknessM: .003 };
  const bridge = add(nose, new THREE.BoxGeometry(plate.widthM, plate.thicknessM, plate.lengthM), metal);
  bridge.position.set(hoopEnd.x, hoopEnd.y, 0);
  Object.assign(bridge.userData, {
    component: 'nose-lower-plate', profile: 'plate', ...plate,
    materialVolumeM3: plate.widthM * plate.thicknessM * plate.lengthM,
  });
  const hands = [];
  for (const sign of [-1, 1]) {
    const ear = roundedRect(.15, 0, .70, .80, .14);
    const mapping = (x, y, z) => {
      const angle = Math.asin(THREE.MathUtils.clamp((y - .40) / .5, -1, 1));
      const radius = .5 - panelDepth / 2 + z;
      return v(x, radius * Math.sin(angle), sign * radius * Math.cos(angle));
    };
    shellPanel(nose, ear, null, mapping, panelDepth, white);
    // Both grips are tangent to the base hoop at its horizontal diameter.
    // Use the hoop points themselves for the two ends of each U-shaped handle.
    const ends = [-1, 1].map(direction => {
      const y = direction * handleLength / 2;
      const anchor = innerNosePoint(hoopStation, sign * Math.acos(y / hoopRadius));
      const end = v(anchor.x, y, sign * handOffset);
      bar(nose, end, anchor, .010).userData.component = 'nose-grip-mount';
      // Connect each ear's internal perimeter to the same hoop nodes.
      bar(nose, anchor, mapping(.164, .40 + y, 0), .008).userData.component = 'nose-ear-link';
      return end;
    });
    const handle = bar(nose, ends[0], ends[1], handleDiameter / 2, grip);
    Object.assign(handle.userData, {
      component: 'nose-grip', clockHour: sign < 0 ? 3 : 9,
      coreOuterDiameterM: .020, proposedTubeWallM: .001,
    });
    hands.push(handle.position.toArray());
  }
  nose.handleLengths = [handleLength, handleLength];
  nose.carrier = {
    position: [.60, -nose.home.position[1], 0],
    facing: [-1, 0, 0],
    hands, gripAxis: [0, 1, 0],
    referenceHeightM: 1.70,
    gripHeightLocalM: hands[0][1],
    gripHeightWorldM: nose.home.position[1] + hands[0][1],
    gripLengthM: handleLength,
    gripOuterDiameterM: handleDiameter,
    handSeparationM: 2 * handOffset,
    minimumFingerClearanceM: Math.sqrt(hoopRadius ** 2 - (handleLength / 2) ** 2) - .010 - handOffset - handleDiameter / 2,
    referenceHeadTopM: 1.70,
    earUpperOuterAtHomeM: 1.76,
    earUpperInnerAtHomeM: 1.732,
    nominalHeadClearanceToEarRimM: .032,
    noseRoofAtHomeM: 1.86,
    status: 'Las dos manijas verticales quedan a la altura del centro del cono. La platina inferior une los extremos del aro, delante del portador. Comprobar agarre, equilibrio y espacio de paso con el intérprete real.',
  };
  function buildFin(piece, sign) {
    // Stations run across the chord. Adjacent stations form one continuous face.
    const ribbon = (rows, material, component, stockArea = 0) => {
      const coordinates = [], indices = [];
      rows.forEach(([x1, x2, y, z], i) => {
        coordinates.push(x1, y, sign * z, x2, y, sign * z);
        if (i > 0) {
          const k = i * 2;
          indices.push(k - 2, k - 1, k, k - 1, k + 1, k);
        }
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(coordinates, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const mesh = add(piece, geometry, material, 'skins');
      Object.assign(mesh.userData, { component, stockAreaM2: stockArea });
      return mesh;
    };
    const halfChord = fin.rootChord / 2;
    const middleRadius = fuselageRadius - panelDepth / 2;
    const innerRadius = fuselageRadius - panelDepth;
    const lateral = (y, radius) => Math.sqrt(radius ** 2 - y ** 2) - middleRadius;
    const rootZ = lateral(rootHalfSpacing, fuselageRadius);
    const tipZ = rootZ + fin.span;
    const tipFront = halfChord - fin.tipChord;
    const halfSkin = fin.skin / 2;
    const skinArea = (fin.rootChord + fin.tipChord) / 2 * Math.hypot(fin.span, fin.rootGap / 2);
    // Both sheets touch on the inside at the tip, leaving a physical edge of 4 mm.
    for (const face of [1, -1]) {
      for (const offset of [-halfSkin, halfSkin]) {
        const rootY = face * (rootHalfSpacing + offset);
        const tipY = face * (halfSkin + offset);
        const skin = ribbon([[-halfChord, halfChord, rootY, rootZ], [tipFront, halfChord, tipY, tipZ]],
          red, 'fin-skin', offset > 0 ? skinArea : 0);
        if (offset > 0) Object.assign(skin.userData, { paintZone: 'alerones', rootZ });
      }
      const y = face * rootHalfSpacing;
      for (const start of fin.tabStarts) {
        const left = start - halfChord;
        const right = left + fin.tabWidth;
        // Centerline goes straight across the empty door, then follows its inner skin.
        const returnRadius = innerRadius - halfSkin;
        const turnZ = lateral(y, returnRadius);
        const returnLength = fin.tabLength - (rootZ - turnZ);
        const theta = Math.asin(y / returnRadius);
        const returnStation = (length, radius, edge1 = left, edge2 = right) => {
          const angle = theta + face * length / returnRadius;
          return [edge1, edge2, radius * Math.sin(angle), radius * Math.cos(angle) - middleRadius];
        };
        const stations = [[left, right, y, rootZ]];
        for (let i = 0; i <= 8; i++) stations.push(returnStation(returnLength * i / 8, returnRadius));
        ribbon(stations, red, 'fin-tab', fin.tabWidth * fin.tabLength);
        // A strip bridges the end of the return and the surrounding skin.
        const adhesiveRadius = innerRadius - fin.skin - .0004;
        ribbon([returnStation(returnLength - .014, adhesiveRadius, left - .012, right + .012),
                returnStation(returnLength + .014, adhesiveRadius, left - .012, right + .012)],
               tape, 'fin-tab-tape');
      }
    }
    // Tape closes the two tapered sides. Its mass is part of the finishing allowance.
    for (const [xAtRoot, xAtTip] of [[-halfChord, tipFront], [halfChord, halfChord]]) {
      const geometry = new THREE.BufferGeometry();
      const outerRoot = rootHalfSpacing + halfSkin;
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([
        xAtRoot, outerRoot, sign * rootZ, xAtRoot, -outerRoot, sign * rootZ,
        xAtTip, fin.skin, sign * tipZ, xAtTip, -fin.skin, sign * tipZ,
      ], 3));
      geometry.setIndex([0, 1, 2, 1, 3, 2]);
      geometry.computeVertexNormals();
      Object.assign(add(piece, geometry, redTape, 'skins').userData, { component: 'fin-seam', stockAreaM2: 0 });
    }
    ribbon([[tipFront, halfChord, fin.skin, tipZ], [tipFront, halfChord, -fin.skin, tipZ]], redTape, 'fin-tip');
  }
  function buildDoor(piece, sign, tail) {
    const outer = roundedRect(-.35, 0, .70, 1.10, .115);
    const hole = tail ? null : circle(0, .91, .13);
    const mapping = (x, y, z) => {
      const angle = Math.asin((y - .55) / fuselageRadius);
      const middleRadius = fuselageRadius - panelDepth / 2;
      const radius = middleRadius + z;
      return v(x, radius * Math.sin(angle), sign * (radius * Math.cos(angle) - middleRadius));
    };
    shellPanel(piece, outer, hole, mapping, panelDepth, white, tail);
    for (const x of [-.29, .29]) {
      tube(piece, Array.from({ length: 37 }, (_, i) => mapping(x, .10 + .90 * i / 36, 0)), .008);
    }
    for (const y of [.14, .37, tail ? 1.0 : 1.075]) bar(piece, mapping(-.29, y, 0), mapping(.29, y, 0), .008);
    doorHandles(piece, mapping, sign);
    const supportBox = new THREE.Box3();
    for (const mesh of piece.frames.filter(mesh => mesh.userData.component)) {
      mesh.geometry.computeBoundingBox();
      mesh.updateMatrix();
      supportBox.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix));
    }
    piece.carrier.supportEnvelope = { min: supportBox.min.toArray(), max: supportBox.max.toArray() };
    if (hole) {
      const apertureBox = new THREE.Box3();
      for (const p of sampleBoundary(hole, .008)) {
        for (const z of [-panelDepth / 2, panelDepth / 2]) apertureBox.expandByPoint(mapping(p.x, p.y, z));
      }
      piece.windowDimensions = { width: .26, height: .26 };
      piece.windowOpening = {
        shape: 'circular',
        widthM: .26, heightM: .26,
        bottomInputM: .78, topInputM: 1.04,
        localBounds: { min: apertureBox.min.toArray(), max: apertureBox.max.toArray() },
        bottomAtHomeM: piece.home.position[1] + apertureBox.min.y,
      };
      piece.carrier.apertureClearanceNominalM = .055 - piece.carrier.cuffLiftM;
      piece.carrier.apertureClearanceM = apertureBox.min.y - supportBox.max.y;
    }
    if (tail) buildFin(piece, sign);
  }
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 'izquierda' : 'derecha';
    const piece = newPiece('ventana-' + side, 'Compuerta con ventana ' + side,
      [.48, .95, sign * .67], { alto: 1.10, ancho: .70, espesor: panelDepth },
      'Compuerta curva de 110 × 70 × 3,5 cm, hueca y redondeada. Ventana circular de 26 cm de diámetro. El apoyo del antebrazo y la empuñadura quedan bajo la ventana. El portador camina hacia la nariz con el panel a su costado.', .55);
    piece.windowDoor = true;
    piece.sideSign = sign;
    buildDoor(piece, sign, false);
  }
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 'izquierda' : 'derecha';
    const piece = newPiece('aleron-' + side, 'Compuerta y alerón ' + side,
      [1.58, .95, sign * .67], { alto: 1.10, ancho: .70, espesor: panelDepth, salidaAleron: fin.span, raizAleron: fin.rootChord, puntaAleron: fin.tipChord, luzRaiz: fin.rootGap },
      'Compuerta curva, cerrada y hueca de 110 × 70 × 3,5 cm y alerón rojo trapezoidal. La raíz mide 60 cm y el extremo, 30 cm. Las dos caras dejan 5 cm de luz en la raíz, se juntan en la punta y se fijan con cuatro pestañas encintadas por dentro. Apoyo de medio antebrazo y empuñadura tipo escudo, con respaldo para la otra mano. El portador mira hacia la nariz y lleva el panel al costado.', .55);
    piece.sideSign = sign;
    buildDoor(piece, sign, true);
  }
  function setFinSpan(metres) {
    if (![.45, .70].includes(metres) || fin.span === metres) return;
    fin.span = metres;
    for (const piece of pieces.filter(p => p.dimensions.salidaAleron !== undefined)) {
      const meshes = piece.skins.filter(mesh => mesh.userData.component?.startsWith('fin-'));
      const oldFin = new Set(meshes);
      piece.skins = piece.skins.filter(mesh => !oldFin.has(mesh));
      for (const mesh of meshes) {
        piece.group.remove(mesh);
        mesh.geometry.dispose();
      }
      piece.dimensions.salidaAleron = metres;
      buildFin(piece, piece.sideSign);
    }
  }
  // Older saved scenes may request rectangular openings. N20-7 has one shape.
  function setWindowShape() { return 'circular'; }
  function setGlazing(enabled) {
    glazingOn = enabled;
    pieces.forEach(p => p.glazing.forEach(mesh => { mesh.visible = enabled; }));
  }
  pieces.forEach(piece => {
    piece.group.position.fromArray(piece.home.position);
    piece.group.rotation.fromArray(piece.home.rotation);
  });
  const specs = {
    revision: 'Nave 2.0 · N20-7 · estudio de cinco piezas', units: 'm',
    carriers: 5, pieces: 5, skins: 'Dos pieles de PP alveolar de 2 mm y 350 g/m² en compuertas y orejas; funda de poliéster ripstop de 140 g/m² por gajos en la nariz roja.',
    structure: 'Aluminio 6063 tubular de pared 1 mm; agarres fijados al bastidor. Diámetros y fijaciones propuestos para prototipo, pendientes de comprobación con el constructor.',
    nose: { length: 1.70, height: .90, proposedWidth: 1.00, earLength: .70, earThickness: panelDepth, earOuterRadius: .50, earLift: .10, earEndClearance: .558, windows: 0, gripHours: [3, 9], lowerPlate: plate },
    doors: { height: 1.10, width: .70, thickness: panelDepth, outerRadius: fuselageRadius, outerSag: fuselageRadius - Math.sqrt(fuselageRadius ** 2 - .55 ** 2), windows: 2, windowDiameter: .26 },
    fins: fin,
    decisions: ['Las orejas y las cuatro compuertas tienen 3,5 cm de espesor exterior total en sus paneles curvos por la última medida indicada.', 'El ancho exterior de nariz de 1 m es una propuesta de estudio.', 'Las compuertas de cola llevan cuatro pasos estrechos para las pestañas de su alerón.', 'El acristalamiento de las ventanas se puede quitar para dejar el hueco abierto.'],
  };
  return { pieces, setFinSpan, setWindowShape, setGlazing, specs };
}
