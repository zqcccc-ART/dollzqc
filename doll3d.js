(() => {
  const get = id => document.getElementById(id);
  const studio = get('doll-studio');
  const canvas = get('studio-canvas');
  const chooser = get('studio-doll');
  const widthControl = get('studio-width');
  const depthControl = get('studio-depth');
  const shapeControl = get('studio-shape');
  const note = get('studio-note');
  const editMode = get('studio-edit');
  const editControls = get('studio-edit-controls');
  const partChooser = get('studio-part');
  const partWidth = get('studio-part-width');
  const partLift = get('studio-part-lift');
  const layerChooser = get('studio-layer');
  const stateDialog = get('studio-states');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    note.textContent = '当前浏览器无法显示 3D 试穿。';
    return;
  }

  const materials = {
    cotton: { name: '棉布', gloss: .075, grain: .15, weave: 1 },
    linen: { name: '亚麻', gloss: .035, grain: .37, weave: 2 },
    velvet: { name: '绒布', gloss: .32, grain: .18, weave: 0 },
    plush: { name: '毛绒', gloss: .035, grain: .16, weave: 0 },
    cottonlinen: { name: '棉麻', gloss: .04, grain: .26, weave: 1 },
    corduroy: { name: '灯芯绒', gloss: .13, grain: .22, weave: 0 },
    wool: { name: '呢料', gloss: .025, grain: .4, weave: 0 },
    denim: { name: '牛仔', gloss: .04, grain: .3, weave: 0 },
    knit: { name: '针织', gloss: .035, grain: .27, weave: 0 },
    satin: { name: '缎面', gloss: .46, grain: .035, weave: 0 },
    detail: { gloss: .16, grain: 0, weave: 0 },
    wood: { gloss: .11, grain: .15, wood: true },
    wicker: { gloss: .08, grain: .35, fiber: true }
  };
  const MathPI = Math.PI;
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  const samples = new Map();
  const cutouts = new Map();
  const cutoutsPending = new Set();
  const settings = new Map();
  const outfits = new Map();
  const stateRecords = new Map();
  const textures = new Map();
  let active = null;
  let geometry = [];
  let yaw = -.23;
  let pitch = .09;
  let drag = null;
  let frame = 0;
  let handles = [];
  let screenBounds = null;
  let hoverCursor = null;
  const layersFor = id => outfits.get(id) || [];
  const regions = {
    body: { head:['头部',2.24,.45], torso:['躯干',1.28,.42], legs:['下身',.53,.38] },
    garment: { shoulder:['领肩',1.55,.25], waist:['腰身',1.05,.28], hem:['下摆',.57,.24] }
  };

  function localFit(point, kind, adjustments) {
    if (!adjustments) return point;
    let width = 1;
    let lift = 0;
    for (const [key, [,center,reach]] of Object.entries(regions[kind])) {
      const change = adjustments[key];
      if (!change) continue;
      const weight = Math.exp(-(((point[1]-center)/reach)**2));
      width += weight * change.width;
      lift += weight * change.lift;
    }
    return [point[0]*width,point[1]+lift,point[2]*(1+(width-1)*.58)];
  }

  function warpBody(faces, fit) {
    if (!fit || !Object.keys(fit).length) return faces;
    return faces.map(face => ({ ...face,
      a:localFit(face.a,'body',fit), b:localFit(face.b,'body',fit), c:localFit(face.c,'body',fit) }));
  }

  function imageSample(url, yCenter) {
    return new Promise(resolve => {
      const photo = new Image();
      photo.onload = () => {
        try {
          const bitmap = document.createElement('canvas');
          bitmap.width = bitmap.height = 60;
          const reader = bitmap.getContext('2d', { willReadFrequently: true });
          reader.drawImage(photo, 0, 0, 60, 60);
          const { data } = reader.getImageData(0, 0, 60, 60);
          const pixel = (x, y) => Array.from(data.subarray((y * 60 + x) * 4, (y * 60 + x) * 4 + 3));
          const median = values => values.sort((a,b) => a - b)[Math.floor(values.length / 2)];
          const patches = [];
          for (let y = yCenter - 4; y <= yCenter + 4; y += 2) {
            for (let x = 22; x <= 37; x += 2) patches.push(pixel(x, y));
          }
          const color = [0,1,2].map(channel => median(patches.map(rgb => rgb[channel])));
          const widths = [];
          for (let y = 21; y < 45; y += 3) {
            const row = [];
            for (let x = 9; x < 51; x++) {
              const rgb = pixel(x,y);
              const difference = rgb.reduce((sum,value,channel) => sum + Math.abs(value - color[channel]),0);
              if (difference < 94) row.push(x);
            }
            if (row.length >= 12 && row[0] < 29 && row.at(-1) > 30) widths.push(row.at(-1) - row[0]);
          }
          resolve({ color, width: widths.length ? median(widths) : null });
        } catch { resolve(null); }
      };
      photo.onerror = () => resolve(null);
      photo.src = url;
    });
  }

  async function estimate(doll) {
    const result = await Promise.all(doll.photos.map((photo, index) => imageSample(photo.url,[21,22,26][index])));
    const colors = result.filter(Boolean).map(item => item.color);
    const tone = colors.length
      ? [0,1,2].map(channel => Math.round(colors.reduce((sum,rgb) => sum + rgb[channel],0) / colors.length * .78 +
          [149,109,76][channel] * .22))
      : [144,103,70];
    const front = result[0]?.width;
    const side = result[2]?.width;
    const silhouette = {
      tone,
      width: front ? clamp(.85 + (front - 31) / 100,.79,1.08) : 1,
      depth: side && front ? clamp(.77 + side / front * .26,.8,1.11) : 1
    };
    samples.set(doll.id, silhouette);
    if (active?.id === doll.id) rebuild();
  }

  function triangle(a, b, c, color, material, faces, center, smooth) {
    const u = b.map((value, index) => value - a[index]);
    const v = c.map((value, index) => value - a[index]);
    const normal = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const length = Math.hypot(...normal);
    if (length < .000001) return;
    const direction = normal.reduce((sum,value,index) =>
      sum + value * ((a[index]+b[index]+c[index])/3 - center[index]),0) < 0 ? -1 : 1;
    faces.push({ a,b,c,color, material, n: normal.map(value => value * direction / length), smooth });
  }

  function mesh(rows, columns, point, color, material, faces, center, normalAt) {
    const vertices = Array.from({ length: rows + 1 }, (_, y) =>
      Array.from({ length: columns + 1 }, (_, x) => point(x / columns, y / rows)));
    const normals = normalAt && vertices.map(row => row.map(normalAt));
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const a = vertices[row][column];
        const b = vertices[row][column+1];
        const c = vertices[row+1][column];
        const d = vertices[row+1][column+1];
        const upper = normals?.[row], lower = normals?.[row+1];
        triangle(a,b,c,color,material,faces,center,upper && [upper[column],upper[column+1],lower[column]]);
        triangle(b,d,c,color,material,faces,center,upper && [upper[column+1],lower[column+1],lower[column]]);
      }
    }
  }

  function ellipsoid(faces, center, radii, color, material = 'plush', tilt = 0, detail = 12) {
    const sine = Math.sin(tilt);
    const cosine = Math.cos(tilt);
    mesh(Math.round(detail * .72), detail, (u,v) => {
      const a = u * 2 * MathPI;
      const b = v * MathPI;
      const x = radii[0] * Math.cos(a) * Math.sin(b);
      const y = radii[1] * Math.cos(b);
      return [center[0] + x*cosine - y*sine, center[1] + y*cosine + x*sine,
        center[2] + radii[2] * Math.sin(a) * Math.sin(b)];
    },color,material,faces,center,point => {
      const x = point[0]-center[0], y = point[1]-center[1], z = point[2]-center[2];
      const localX = (x*cosine+y*sine)/(radii[0]**2);
      const localY = (-x*sine+y*cosine)/(radii[1]**2);
      const normal = [localX*cosine-localY*sine,localX*sine+localY*cosine,z/(radii[2]**2)];
      const length = Math.hypot(...normal);
      return normal.map(value => value/length);
    });
  }

  function hexColor(hex) {
    return [1,3,5].map(offset => parseInt(hex.slice(offset,offset+2),16));
  }

  function buildGarment(faces, garment, w, d, sizeAt = null, layer = 0) {
    const color = hexColor(garment.color);
    const skirt = ['skirt','pleated'].includes(garment.type);
    const dress = garment.type === 'dress';
    const proportion = garment.proportion || .5;
    const bottom = skirt ? clamp(1.15-proportion*1.52,.25,.82) : clamp(1.58-proportion*1.93,.42,.94);
    const center = [0,.96,0];
    const clearance = Math.min(.16, layer*.033);
    const binding = color.map(value => Math.round(value*.78));
    const stitch = color.map(value => Math.round(value*.7+62));
    function bodyAt(y) {
      if (sizeAt) {
        const rows = [sizeAt(y-.08),sizeAt(y),sizeAt(y+.08)];
        if(!['vest','skirt'].includes(garment.type)) return [Math.max(...rows.map(r=>r.w)),Math.max(...rows.map(r=>r.d))];
        return [(rows[0].w+2*rows[1].w+rows[2].w)/4,(rows[0].d+2*rows[1].d+rows[2].d)/4];
      }
      const radius = Math.sqrt(Math.max(.22,1-((y-1.03)/.77)**2));
      return [.65*radius*w,.45*radius*d];
    }
    const waist = bodyAt(1.09);
    const fitPoint = point => localFit(point,'garment',garment.fit);
    const cloth = (rows,columns,point,tone=color) => mesh(rows,columns,point,tone,garment.material,faces,center,p=>{
      const n=[p[0]/(w*w),.10,p[2]/(d*d)],length=Math.hypot(...n)||1;
      return n.map(v=>v/length);
    });
    if (['beret','bucket'].includes(garment.type)) {
      const beret=garment.type==='beret',head=sizeAt?sizeAt(2.56):{w:.81*w,d:.55*d};
      const rx=Math.max(.81*w,head.w)+.07,rz=Math.max(.55*d,head.d)+.07;
      const base=2.58,hatCenter=[0,base,0];
      mesh(18,64,(u,v)=>{
        const a=u*2*MathPI,t=v*MathPI/2,r=beret?Math.cos(t)*(1+.18*Math.sin(t*2)):1-v*.25;
        return fitPoint([Math.sin(a)*rx*r+(beret?v*.12:0),base+(beret?.32:.38)*Math.sin(t),Math.cos(a)*rz*r]);
      },color,garment.material,faces,hatCenter);
      // The bucket crown has a flat closed top; the beret tapers to its center.
      if(!beret)mesh(8,64,(u,v)=>{const a=u*2*MathPI;return fitPoint([Math.sin(a)*rx*.75*v,base+.38,Math.cos(a)*rz*.75*v]);},color,garment.material,faces,[0,base+.38,0]);
      mesh(5,64,(u,v)=>{
        const a=u*2*MathPI,r=1+(beret?.01:.24)*v;
        return fitPoint([Math.sin(a)*rx*r,base-.035-(beret?.05:.09)*v,Math.cos(a)*rz*r]);
      },binding,garment.material,faces,hatCenter);
      if(beret)ellipsoid(faces,fitPoint([.12,base+.34,0]),[.035,.06,.035],binding,garment.material,0,12);
      return;
    }
    if(['shoes','boots'].includes(garment.type)) {
      for(const side of [-1,1]) {
        const x=side*.31*w,rx=.28*w,rz=.34*d,cy=.25;
        ellipsoid(faces,fitPoint([x,.09,.16*d]),[rx,.065,rz],binding,garment.material,0,24);
        mesh(16,40,(u,v)=>{
          const a=u*2*MathPI,t=v*MathPI/2;
          return fitPoint([x+Math.sin(a)*rx*Math.cos(t),.13+.23*Math.sin(t),.16*d+Math.cos(a)*rz*Math.cos(t)]);
        },color,garment.material,faces,[x,cy,.16*d]);
        if(garment.type==='boots')mesh(12,40,(u,v)=>{
          const a=u*2*MathPI,r=1+v*.04;
          return fitPoint([x+Math.sin(a)*rx*.87*r,.23+v*.29,.08*d+Math.cos(a)*rz*.74*r]);
        },color,garment.material,faces,[x,.35,.08*d]);
        else mesh(2,32,(u,v)=>{
          const a=u*2*MathPI;
          return fitPoint([x+Math.sin(a)*rx*.65,.33+v*.025,.08*d+Math.cos(a)*rz*.65]);
        },binding,garment.material,faces,[x,.33,.08*d]);
      }
      return;
    }
    if(['shorts','pants'].includes(garment.type)) {
      const hem=garment.type==='pants'?.16:.59;
      cloth(12,56,(u,v)=>{const a=u*2*MathPI,y=.77+v*.39,r=bodyAt(y);return fitPoint([Math.sin(a)*(r[0]+.06+clearance),y,Math.cos(a)*(r[1]+.09+clearance)]);});
      for(const side of [-1,1])mesh(18,40,(u,v)=>{
        const a=u*2*MathPI,y=hem+v*(.86-hem),rx=(.27+.06*v)*w,rz=(.32+.025*v)*d;
        return fitPoint([side*.31*w+Math.sin(a)*rx,y,.08*d+Math.cos(a)*rz+clearance]);
      },color,garment.material,faces,[side*.31*w,.54,.08*d]);
      mesh(3,56,(u,v)=>{const a=u*2*MathPI,y=1.12+v*.055,r=bodyAt(y);return fitPoint([Math.sin(a)*(r[0]+.07+clearance),y,Math.cos(a)*(r[1]+.10+clearance)]);},binding,garment.material,faces,center);
      return;
    }
    if(garment.type==='shirt') {
      cloth(24,60,(u,v)=>{const a=u*2*MathPI,y=bottom+v*(1.61-bottom),r=bodyAt(y);return fitPoint([Math.sin(a)*(r[0]+.08+clearance),y,Math.cos(a)*(r[1]+.1+clearance)]);});
      for(const side of [-1,1])mesh(14,36,(u,v)=>{
        const a=u*2*MathPI,y=1.17+v*.36,x=side*(.72-.12*v)*w;
        return fitPoint([x+Math.sin(a)*.245*w,y,.13*d+Math.cos(a)*.28*d]);
      },color,garment.material,faces,[side*.66*w,1.35,.13*d]);
      mesh(3,56,(u,v)=>{const a=u*2*MathPI,r=bodyAt(1.61);return fitPoint([Math.sin(a)*(r[0]+.08+clearance),1.58+v*.045,Math.cos(a)*(r[1]+.105+clearance)]);},binding,garment.material,faces,center);
      return;
    }
    if (garment.type === 'scarf') {
      const neck=bodyAt(1.64),rx=neck[0]*.70+.06+clearance,rz=neck[1]+.10+clearance;
      cloth(12,56,(u,v) => {
        const a=u*2*MathPI,b=v*2*MathPI;
        return fitPoint([Math.sin(a)*(rx+.045*Math.cos(b)),1.64+.065*Math.sin(b),Math.cos(a)*(rz+.045*Math.cos(b))]);
      });
      const tail=clamp(proportion*1.5,.3,.72);
      for(const side of [-1,1]) mesh(16,6,(u,v) => {
        const y=1.62-v*tail,body=bodyAt(y);
        return fitPoint([side*(.08+v*.09)+(u-.5)*.14,y,body[1]+.17+clearance+Math.sin(v*MathPI)*.025]);
      },color,garment.material,faces,center);
      return;
    }
    if(garment.type === 'cape') {
      const hem=clamp(1.65-proportion*1.8,.48,1.15);
      const capeSurface=(u,v,offset=0) => {
        const a=.14+u*(2*MathPI-.28),y=hem+v*(1.66-hem);
        const fall=1-v,body=bodyAt(y),r=Math.max(.30+fall*.83*w,body[0]+.12*fall);
        const wave=Math.sin(a*8)*.025*fall;
        const depth=Math.max(body[1]+.10,.28+fall*.44*d);
        return fitPoint([Math.sin(a)*(r+wave+offset+clearance),y,Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.55*(depth+wave+offset+clearance)]);
      };
      cloth(22,60,capeSurface);
      mesh(2,60,(u,v)=>capeSurface(u,v*.025,.012),binding,garment.material,faces,center);
      mesh(2,60,(u,v)=>capeSurface(u,1-v*.05,.013),binding,garment.material,faces,center);
      ellipsoid(faces,fitPoint([0,1.56,.33+clearance]),[.045,.04,.02],[226,196,151],'detail',0,12);
      return;
    }
    if(['pinafore','apron'].includes(garment.type)) {
      const pinafore=garment.type==='pinafore';
      if(pinafore) buildGarment(faces,{...garment,type:'skirt',proportion:proportion*.72},w,d,sizeAt,layer);
      const base=pinafore?1.10:clamp(1.54-proportion*1.7,.43,.84);
      const bibSurface=(u,v,offset=0) => {
        const y=base+v*(1.48-base),body=bodyAt(y);
        const width=y>1.18?.42:1.05;
        const a=(u-.5)*2*width;
        return fitPoint([Math.sin(a)*(body[0]+.07+clearance),y,(.88+.12*Math.cos(a))*(body[1]+.18+clearance)+offset]);
      };
      cloth(24,32,bibSurface);
      mesh(2,32,(u,v)=>bibSurface(u,v*.03,.012),binding,garment.material,faces,center);
      for(const side of [-1,1]) {
        mesh(24,3,(u,v)=>{
          const a=v*MathPI;
          const y=1.31+Math.sin(a)*.38,r=bodyAt(y);
          return fitPoint([side*.24*w+(u-.5)*.075,y,Math.cos(a)*(r[1]+.18+clearance)]);
        },binding,garment.material,faces,center);
        ellipsoid(faces,fitPoint([side*.15*w,1.40,.46*d+.10+clearance]),[.027,.028,.015],[226,196,151],'detail',0,10);
      }
      if(!pinafore) {
        mesh(3,52,(u,v)=>{
          const a=u*2*MathPI,y=1.12+(v-.5)*.065,r=bodyAt(y);
          return fitPoint([Math.sin(a)*(r[0]+.08+clearance),y,Math.cos(a)*(r[1]+.12+clearance)]);
        },binding,garment.material,faces,center);
      }
      mesh(8,12,(u,v)=>{
        const y=(pinafore?1.18:.9)+v*.15,r=bodyAt(y);
        return fitPoint([(u-.5)*.24*w,y,r[1]+.21+clearance]);
      },binding,garment.material,faces,center);
      return;
    }
    function surface(u,v,offset = 0) {
      const a = skirt || dress ? u*2*MathPI : .085 + u*(2*MathPI-.17);
      const top = skirt ? 1.12 : 1.65-Math.abs(Math.sin(a))**6*.35-Math.max(0,Math.cos(a))**16*.18;
      const hem = dress ? clamp(1.45-proportion*1.8,.24,.66) : bottom;
      const y = hem + v*(top-hem);
      const body = bodyAt(y);
      const fall = (1-v)**.8;
      const flared = skirt || (dress && y<1.12);
      const flare = dress ? clamp((1.12-y)/Math.max(.1,1.12-hem),0,1) : fall;
      const wave = garment.type==='pleated' ? (Math.abs(Math.sin(a*10))-.5)*.14
        : flared ? Math.sin(a*9+.4)*.064+Math.cos(a*5)*.02 : Math.sin(a*6+v*3)*.012;
      const span = flared ? Math.max(waist[0]+.045+flare*(.21+wave),body[0]+.045)
        : body[0]+.035+wave*(.5+fall);
      const depth = flared ? Math.max(waist[1]+.05+flare*(.16+wave),body[1]+.055)
        : body[1]+.065+wave;
      // The squarer cross-section keeps the cloth above the photographic relief at the side seams.
      const side = Math.sin(a), front = Math.cos(a);
      const squash = sizeAt ? (['vest','skirt'].includes(garment.type) ? .78 : .55) : 1;
      return localFit([Math.sign(side)*Math.abs(side)**squash*(span+offset+clearance),y,
        Math.sign(front)*Math.abs(front)**squash*(depth+offset+clearance)],'garment',garment.fit);
    }
    const columns=garment.type==='pleated'?100:60;
    if(['vest','skirt','pleated'].includes(garment.type)) mesh(24,columns,surface,color,garment.material,faces,center);
    else cloth(24,columns,surface);
    mesh(2,44,(u,v) => surface(u,v*.046,.012),binding,garment.material,faces,center);
    mesh(2,44,(u,v) => surface(u,1-v*(skirt ? .11 : .045),.013),binding,garment.material,faces,center);
    mesh(1,44,(u,v) => surface(u,.051+v*.009,.014),stitch,garment.material,faces,center);
    if(dress) mesh(3,60,(u,v)=>{
      const a=u*2*MathPI,y=1.12+(v-.5)*.065,r=bodyAt(y);
      return fitPoint([Math.sin(a)*(r[0]+.06+clearance),y,Math.cos(a)*(r[1]+.08+clearance)]);
    },binding,garment.material,faces,center);
    if (!skirt && !dress) {
      for (const edge of [0,1]) {
        mesh(12,2,(u,v) => surface(edge ? 1-u*.016 : u*.016,v,.014),binding,garment.material,faces,center);
      }
      for (const v of [.26,.48,.7]) {
        const point = surface(.014,v,.025);
        ellipsoid(faces,point,[.029,.03,.014],[226,196,151],'detail',0,10);
        ellipsoid(faces,[point[0]-.007,point[1],point[2]+.013],[.004,.004,.004],[103,74,53],'detail',0,5);
        ellipsoid(faces,[point[0]+.007,point[1],point[2]+.013],[.004,.004,.004],[103,74,53],'detail',0,5);
      }
    }
  }

  function buildDoll(doll, clothes, garmentOnly = false, savedBody, seated = false, typing = 0) {
    const s = samples.get(doll.id) || { tone: [139,102,72], width: 1, depth: 1 };
    const adjust = savedBody || settings.get(doll.id) || { shape: 'photo', width: 1, depth: 1 };
    const w = s.width * adjust.width;
    const d = s.depth * adjust.depth;
    const tone = s.tone;
    const pale = tone.map((v,index) => Math.round(v*.4 + [246,225,200][index]*.6));
    const dark = [43,32,25];
    const faces = [];
    const garments = Array.isArray(clothes) ? clothes : clothes ? [clothes] : [];
    if (adjust.shape === 'photo' && cutouts.get(doll.id)) {
      const photo = window.photoMesh.outline(cutouts.get(doll.id),adjust.width,adjust.depth);
      if (!garmentOnly) faces.push(...photo.faces);
      garments.forEach((garment,index) => buildGarment(faces,garment,adjust.width,adjust.depth,photo.sizeAt,index));
      return warpBody(faces,adjust.fit);
    }
    const limb = (x,y,z,rx,ry,rz,color=tone,material='plush',tilt=0,detail=20) =>
      ellipsoid(faces,[x*w,y,z*d],[rx*w,ry,rz*d],color,material,tilt,detail);
    if (!garmentOnly) {
      const bodyDrop = seated ? .28 : 0;
      limb(0,1.03-bodyDrop,0,.65,.77,.45,tone,'plush',0,32);
      limb(0,1.12-bodyDrop,.35,.38,.38,.13,pale,'plush',0,22);
      for (const side of [-1,1]) {
        if (seated) limb(side*.37,.25,.35,.25,.25,.46,tone,'plush',side*.16);
        else limb(side*.31,.35,.08,.24,.35,.28,tone,'plush',side*-.1);
        if (typing) limb(side*.60,1.16-bodyDrop+(typing === side ? .07 : 0),.34,.20,.27,.34,tone,'plush',side*.18);
        else limb(side*.67,1.16-bodyDrop,.13,.22,.44,.23,tone,'plush',side*.25);
        if (adjust.shape !== 'doll') {
          limb(side*.67,2.65-bodyDrop,-.04,.30,.29,.23);
          limb(side*.69,2.68-bodyDrop,.14,.18,.17,.065,pale);
        }
      }
      limb(0,2.08-bodyDrop,0,.885,.64,.62,tone,'plush',0,38);
      if (adjust.shape !== 'doll') {
        limb(0,1.94-bodyDrop,.54,.275,.19,.13,[244,229,205],'plush',0,16);
        limb(0,2.01-bodyDrop,.658,.091,.064,.055,dark,'detail',0,12);
        limb(-.035,1.94-bodyDrop,.661,.026,.044,.022,dark,'detail',-.48,8);
        limb(.035,1.94-bodyDrop,.661,.026,.044,.022,dark,'detail',.48,8);
        limb(0,.75-bodyDrop,-.39,.19,.18,.16);
      } else {
        limb(0,1.99-bodyDrop,.606,.075,.075,.045,pale);
      }
      for (const side of [-1,1]) {
        limb(side*.36,2.13-bodyDrop,.552,.074,.088,.040,dark,'detail',0,12);
        limb(side*.475,2.01-bodyDrop,.501,.071,.027,.022,[131,168,168],'detail',0,9);
      }
    }
    if (!seated) garments.forEach((garment,index) => buildGarment(faces,garment,w,d,null,index));
    else {
      const sewn = [];
      garments.forEach((garment,index) => buildGarment(sewn,garment,w,d,null,index));
      const lower = ([x,y,z]) => [x,y-.28,z+Math.max(0,1-y)*.25];
      for (const face of sewn) faces.push({...face,a:lower(face.a),b:lower(face.b),c:lower(face.c)});
    }
    return warpBody(faces,adjust.fit);
  }

  function noisePattern(context, name) {
    if (textures.has(name)) return textures.get(name);
    const tile = document.createElement('canvas');
    const plush = name === 'plush';
    const size = plush ? 56 : 28;
    tile.width = tile.height = size;
    const ink = tile.getContext('2d');
    let random = 53;
    for (let index = 0; index < (plush ? 720 : 155); index++) {
      random = (random * 48271) % 2147483647;
      const x = random % size;
      const y = (random >> 7) % size;
      ink.fillStyle = plush ? (index % 3 ? '#fff7dd63' : '#29191163') : (index % 3 ? '#fff9' : '#1c140dc2');
      if (plush) ink.fillRect(x+.12,y+.12,index % 5 === 0 ? 1.25 : .84,.8);
      else ink.fillRect(x,y,index % 9 === 0 ? 2 : 1,1);
    }
    if (materials[name].weave) {
      ink.strokeStyle = '#55301b85';
      ink.lineWidth = materials[name].weave === 2 ? .9 : .5;
      for (let offset = 0; offset < 28; offset += materials[name].weave === 2 ? 4 : 2) {
        ink.beginPath(); ink.moveTo(offset,0); ink.lineTo(offset,28); ink.stroke();
        ink.beginPath(); ink.moveTo(0,offset); ink.lineTo(28,offset); ink.stroke();
      }
    }
    if (name === 'corduroy') {
      for (let x = 0; x < size; x += 4) {
        ink.fillStyle = '#fff7df70'; ink.fillRect(x, 0, 1, size);
        ink.fillStyle = '#382b264d'; ink.fillRect(x + 2, 0, 1, size);
      }
    }
    if (name === 'denim') {
      ink.strokeStyle = '#fff5d896'; ink.lineWidth = .7;
      for (let x = -size; x < size * 2; x += 4) {
        ink.beginPath(); ink.moveTo(x,0); ink.lineTo(x-size,size); ink.stroke();
      }
    }
    if (name === 'knit') {
      ink.strokeStyle = '#503b2f77'; ink.lineWidth = .7;
      for (let y = 0; y < size; y += 7) for (let x = 0; x < size; x += 7) {
        ink.beginPath(); ink.moveTo(x,y); ink.quadraticCurveTo(x+1,y+4,x+3.5,y+6); ink.quadraticCurveTo(x+6,y+4,x+7,y); ink.stroke();
      }
    }
    const pattern = context.createPattern(tile,'repeat');
    textures.set(name,pattern);
    return pattern;
  }

  function smoothTriangleColor(context, points, light, colorAt) {
    const [a,b,c] = points;
    const [start,second,third] = light;
    const low = Math.min(...light), high = Math.max(...light);
    const dx = b[0]-a[0], dy = b[1]-a[1], ex = c[0]-a[0], ey = c[1]-a[1];
    const area = dx*ey-dy*ex;
    if (high-low < .013 || Math.abs(area) < .2) return colorAt((start+second+third)/3);
    const gx = ((second-start)*ey-(third-start)*dy)/area;
    const gy = ((third-start)*dx-(second-start)*ex)/area;
    const norm = gx*gx+gy*gy;
    const from = (low-start)/norm, to = (high-start)/norm;
    const shade = context.createLinearGradient(a[0]+gx*from,a[1]+gy*from,a[0]+gx*to,a[1]+gy*to);
    shade.addColorStop(0,colorAt(low));
    shade.addColorStop(1,colorAt(high));
    return shade;
  }

  const depthCanvas = document.createElement('canvas');
  const depthContext = depthCanvas.getContext('2d');
  let depthBuffer, depthImage;

  function paintSolidDoll(context, drawn, width, height, density, framing, vertexLight, softRoom = false) {
    const resolution = Math.min(density*1.25,850/Math.max(width,height));
    const w = Math.max(1,Math.ceil(width*resolution)), h = Math.max(1,Math.ceil(height*resolution));
    if (!depthImage || depthCanvas.width !== w || depthCanvas.height !== h) {
      depthCanvas.width = w;
      depthCanvas.height = h;
      depthBuffer = new Float32Array(w*h);
      depthImage = depthContext.createImageData(w,h);
    }
    depthBuffer.fill(0);
    const pixels = depthImage.data;
    pixels.fill(0);
    const scale = framing.scale*resolution;
    const ox = framing.x*resolution, oy = framing.y*resolution;
    for (const { face,n,a,b,c } of drawn) {
      const ax=a[0]*scale+ox, ay=a[1]*scale+oy, bx=b[0]*scale+ox, by=b[1]*scale+oy;
      const cx=c[0]*scale+ox, cy=c[1]*scale+oy;
      const dx=bx-ax, dy=by-ay, ex=cx-ax, ey=cy-ay;
      const area=dx*ey-dy*ex;
      if (Math.abs(area)<.001) continue;
      const minX=Math.max(0,Math.floor(Math.min(ax,bx,cx))), maxX=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
      const minY=Math.max(0,Math.floor(Math.min(ay,by,cy))), maxY=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
      const az=1/(5.5-a[2]), bz=1/(5.5-b[2])-az, cz=1/(5.5-c[2])-az;
      const flat=clamp(-n[0]*.34+n[1]*.59+n[2]*.68,0,1);
      const [l0,l1,l2]=face.smooth ? face.smooth.map(vertexLight) : [flat,flat,flat];
      const mat=materials[face.material] || materials.cotton;
      const [red,green,blue]=face.color;
      for (let y=minY;y<=maxY;y++) {
        const py=y+.5-ay;
        for (let x=minX;x<=maxX;x++) {
          const px=x+.5-ax;
          const u=(px*ey-py*ex)/area, v=(dx*py-dy*px)/area;
          if (u<-.00001 || v<-.00001 || u+v>1.00001) continue;
          const pixel=y*w+x;
          const z=az+u*bz+v*cz;
          if (z<=depthBuffer[pixel]) continue;
          depthBuffer[pixel]=z;
          const light=l0+u*(l1-l0)+v*(l2-l0);
          const tone=softRoom ? .69+light*.36 : (face.smooth ? .63+light*.47 : .54+light*.52);
          const spec=light**7*mat.gloss*(softRoom ? 90 : 150);
          const noise=mat.grain ? (((Math.imul(pixel+749,0x45d9f3b) >>> 16)%21)-10)*mat.grain*(softRoom ? .55 : 1) : 0;
          const weave=mat.weave && (x%(mat.weave+2)===0 || y%(mat.weave+2)===0) ? -mat.weave*(softRoom ? 1 : 2) : 0;
          const i=pixel*4;
          let grain = 0;
          if (mat.wood || mat.fiber) {
            const localX = face.a[0]+u*(face.b[0]-face.a[0])+v*(face.c[0]-face.a[0]);
            const localY = face.a[1]+u*(face.b[1]-face.a[1])+v*(face.c[1]-face.a[1]);
            const localZ = face.a[2]+u*(face.b[2]-face.a[2])+v*(face.c[2]-face.a[2]);
            grain = mat.wood
              ? 2.8*Math.sin((localY+localZ)*210 + Math.sin(localX*7)*2)
              : 2*Math.sin((localX+localZ)*160)*Math.sin(localY*225);
          }
          pixels[i]=red*tone+spec+noise+weave+grain;
          pixels[i+1]=green*tone+spec+noise+weave+grain;
          pixels[i+2]=blue*tone+spec+noise+weave+grain;
          pixels[i+3]=255;
        }
      }
    }
    depthContext.putImageData(depthImage,0,0);
    context.drawImage(depthCanvas,0,0,width,height);
  }

  function paint(element, context, faces, turn, elevation, itemOnly = false, roomView = null, fitToCanvas = false) {
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const density = Math.min(devicePixelRatio || 1,2);
    const width = box.width;
    const height = box.height;
    if (element.width !== Math.round(width*density) || element.height !== Math.round(height*density)) {
      element.width = Math.round(width*density);
      element.height = Math.round(height*density);
    }
    context.setTransform(density,0,0,density,0,0);
    context.clearRect(0,0,width,height);
    const scale = roomView ? Math.min(width/roomView.width,height/roomView.height)
      : Math.min(width/(itemOnly ? 2.2 : 2.9), height/(itemOnly ? 1.7 : 3.4));
    const cy = roomView ? roomView.height*.42 : itemOnly ? 1 : 1.45;
    const centerY = roomView ? height*.94-cy*scale : height/2;
    const cos = Math.cos(turn), sin = Math.sin(turn);
    const pcos = Math.cos(elevation), psin = Math.sin(elevation);
    function turnPoint([x,y,z]) {
      const front = z*cos-x*sin;
      return [x*cos+z*sin, y*pcos-front*psin, y*psin+front*pcos];
    }
    function project(point) {
      const [x,y,z] = turnPoint([point[0],point[1]-cy,point[2]]);
      const factor = 5.5 / (5.5-z);
      return [width/2+x*scale*factor,centerY-y*scale*factor,z];
    }
    if (!faces.length) return;
    const grounded = roomView?.grounded;
    const solid = !faces.some(face => face.texture);
    const drawn = [];
    const bounds = { left:Infinity, right:-Infinity, top:Infinity, bottom:-Infinity };
    const occupantBounds = new Map();
    for (const face of faces) {
      const n = turnPoint(face.n);
      if ((!solid || !grounded) && n[2] < -.14) continue;
      const a = project(face.a), b = project(face.b), c = project(face.c);
      let limits = bounds;
      if (face.occupant) {
        if (!occupantBounds.has(face.occupant)) {
          occupantBounds.set(face.occupant,{left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity});
        }
        limits = occupantBounds.get(face.occupant);
      }
      for (const [x,y] of [a,b,c]) {
        limits.left=Math.min(limits.left,x); limits.right=Math.max(limits.right,x);
        limits.top=Math.min(limits.top,y); limits.bottom=Math.max(limits.bottom,y);
      }
      drawn.push({ face,n,a,b,c,z:(a[2]+b[2]+c[2])/3 });
    }
    if (!drawn.length) return;
    const framing = { scale:1,x:0,y:0 };
    if (fitToCanvas || grounded) {
      const inset = grounded ? Math.min(8,Math.min(width,height)*.025)
        : Math.min(20,Math.min(width,height)*.07);
      const fit = Math.min(1,(width-2*inset)/Math.max(1,bounds.right-bounds.left),
        (height-2*inset)/Math.max(1,bounds.bottom-bounds.top));
      const midpointX = (bounds.left+bounds.right)/2;
      const midpointY = (bounds.top+bounds.bottom)/2;
      Object.assign(framing,{scale:fit,x:width/2-midpointX*fit,
        y:grounded ? height-inset-bounds.bottom*fit : height/2-midpointY*fit});
    }
    if (!fitToCanvas) {
      const ground = grounded ? bounds.bottom*framing.scale+framing.y : centerY + cy*scale*.95;
      const radius = grounded ? Math.min(width*.47,(bounds.right-bounds.left)*framing.scale*.56) : scale;
      if (radius > 0) {
        context.save();
        context.translate(width/2,ground);
        context.scale(1,grounded ? .23 : .29);
        const shadow = context.createRadialGradient(0,0,0,0,0,radius);
        shadow.addColorStop(0,grounded ? '#48332650' : '#48332669');
        shadow.addColorStop(1,'#48332600');
        context.fillStyle = shadow;
        context.fillRect(-radius,-radius,radius*2,radius*2);
        context.restore();
      }
    }
    const litNormals = new WeakMap();
    const result = {project,bounds,top:bounds.top*framing.scale+framing.y};
    if (roomView?.slots) {
      const unitX = x => (x*framing.scale+framing.x)/width;
      const unitY = y => (y*framing.scale+framing.y)/height;
      result.slots = roomView.slots.map(position => {
        const [x,y] = project(position);
        return {x:unitX(x),y:unitY(y)};
      });
      result.occupants = Array.from(occupantBounds,([id,box]) => ({
        id,left:unitX(box.left),right:unitX(box.right),top:unitY(box.top),bottom:unitY(box.bottom)
      }));
    }
    function vertexLight(normal) {
      const cached = litNormals.get(normal);
      if (cached !== undefined) return cached;
      const [x,y,z] = turnPoint(normal);
      const key = clamp(-x*.38+y*.56+z*.54,0,1);
      const bounce = clamp(x*.50+y*.19+z*.32,0,1);
      const light = .78*key+.22*bounce;
      litNormals.set(normal,light);
      return light;
    }
    if (solid) {
      paintSolidDoll(context,drawn,width,height,density,framing,vertexLight,Boolean(roomView));
      return result;
    }
    context.save();
    context.translate(framing.x,framing.y);
    context.scale(framing.scale,framing.scale);
    drawn.sort((a,b) => a.z-b.z);
    for (const { face,n,a,b,c } of drawn) {
      if (face.texture) {
        window.photoMesh.paintTexture(context,face,[a,b,c]);
        continue;
      }
      const mat = materials[face.material] || materials.cotton;
      const lit = clamp(n[0]*-.34+n[1]*.59+n[2]*.68,0,1);
      const colorAt = light => {
        const spec = Math.pow(light,7)*mat.gloss;
        const tone = face.smooth ? .63+light*.47 : .5+light*.57;
        const rgb = face.color.map(value => Math.round(clamp(value*tone+spec*165,0,255)));
        return `rgb(${rgb.join(',')})`;
      };
      context.beginPath();
      context.moveTo(a[0],a[1]); context.lineTo(b[0],b[1]); context.lineTo(c[0],c[1]); context.closePath();
      context.fillStyle = context.strokeStyle = face.smooth
        ? smoothTriangleColor(context,[a,b,c],face.smooth.map(vertexLight),colorAt)
        : colorAt(lit);
      context.lineWidth = .6;
      context.fill();
      context.stroke();
      if (mat.grain) {
        context.globalAlpha = mat.grain;
        context.fillStyle = noisePattern(context,face.material);
        context.fill();
        context.globalAlpha = 1;
      }
    }
    context.restore();
    return result;
  }

  function draw() {
    frame = 0;
    const view = paint(canvas,ctx,geometry,yaw,pitch);
    const project = view?.project;
    screenBounds = view?.bounds || null;
    handles = [];
    const group = regions[editMode.value];
    if (!project || !group || !active) return;
    for (const [key,[,height]] of Object.entries(group)) {
      const [x,y] = project([0,height,.58]);
      handles.push({key,x,y});
      ctx.beginPath();
      ctx.arc(x,y,key === partChooser.value ? 9 : 6,0,2*MathPI);
      ctx.fillStyle = key === partChooser.value ? '#db9962' : '#f8e4bd';
      ctx.strokeStyle = '#78523a';
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
    }
  }
  function redraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function rebuild() {
    const layers = active ? layersFor(active.id) : [];
    geometry = active ? buildDoll(active,layers) : [];
    const selectedLayer = layerChooser.value;
    const layerIds = layers.map(item => item.id);
    if (Array.from(layerChooser.options).map(option => option.value).join() !== layerIds.join()) {
      layerChooser.replaceChildren(...layers.map(item => new Option(item.name,item.id)));
    }
    const layer = layerIds.includes(selectedLayer) ? selectedLayer : layerIds.at(-1);
    if (layer) layerChooser.value = layer;
    get('studio-layers').hidden = !layers.length;
    get('studio-undress').hidden = !layers.length;
    get('studio-outer-layer').disabled = layers.length < 2 || layer === layerIds.at(-1);
    editMode.querySelector('[value="garment"]').disabled = !layers.length;
    if (editMode.value === 'garment' && editMode.querySelector('[value="garment"]').disabled) {
      editMode.value = 'orbit';
      updateEditInputs();
    }
    redraw();
  }
  function select(id) {
    const doll = dollProfiles.find(item => item.id === id);
    if (!doll) return;
    if (active?.id !== doll.id) editMode.value = 'orbit';
    active = doll;
    studio.hidden = false;
    chooser.textContent = doll.name;
    const value = settings.get(doll.id) || { shape: 'photo', width: 1, depth: 1 };
    settings.set(doll.id,value);
    shapeControl.value = value.shape;
    widthControl.value = value.width;
    depthControl.value = value.depth;
    rebuild();
    updateEditInputs();
    if (cutouts.has(doll.id)) {
      if (!layersFor(doll.id).length) note.textContent = cutouts.get(doll.id)
        ? '三张照片已贴合到有厚度的轮廓上，拖动查看。'
        : '照片背景难以分离，暂用可调的近似模型。';
      return;
    }
    note.textContent = '正在从三视图提取轮廓…';
    if (cutoutsPending.has(doll.id)) return;
    cutoutsPending.add(doll.id);
    window.photoMesh.prepare(doll).then(result => {
      cutoutsPending.delete(doll.id);
      cutouts.set(doll.id,result);
      if (!result && !samples.has(doll.id)) void estimate(doll);
      if (active?.id === doll.id) select(doll.id);
    });
  }
  function refresh() {
    const id = workbench.dataset.activeDoll;
    if (id) select(id);
    else {
      active = null;
      studio.hidden = true;
      rebuild();
    }
  }
  get('studio-exit').addEventListener('click', () => {
    if (packing) closePackaging();
    delete workbench.dataset.activeDoll;
    workbench.dispatchEvent(new Event('dolls-updated'));
    get('workbench-title').focus();
  });
  for (const input of [shapeControl,widthControl,depthControl]) {
    input.addEventListener('input', () => {
      if (!active) return;
      Object.assign(settings.get(active.id),{ shape: shapeControl.value, width: Number(widthControl.value), depth: Number(depthControl.value) });
      rebuild();
    });
  }
  studio.querySelectorAll('[data-orbit]').forEach(button => button.addEventListener('click', () => {
    yaw = Number(button.dataset.orbit)*MathPI/180;
    pitch = .09;
    redraw();
  }));
  function fitOwner() {
    if (!active) return null;
    return editMode.value === 'body' ? settings.get(active.id)
      : editMode.value === 'garment' ? layersFor(active.id).find(garment => garment.id === layerChooser.value) : null;
  }
  function currentFit() {
    return fitOwner()?.fit?.[partChooser.value] || { width:0,lift:0 };
  }
  function updateEditInputs() {
    const group = regions[editMode.value];
    editControls.hidden = !group;
    canvas.classList.toggle('editing-parts',Boolean(group));
    if (!group) return;
    const selected = partChooser.value;
    partChooser.replaceChildren(...Object.entries(group).map(([key,[label]]) => new Option(label,key)));
    if (group[selected]) partChooser.value = selected;
    const fit = currentFit();
    partWidth.value = fit.width;
    partLift.value = fit.lift;
  }
  function changeFit(width,lift) {
    const owner = fitOwner();
    if (!owner || !partChooser.value) return;
    owner.fit ||= {};
    owner.fit[partChooser.value] = { width:clamp(width,-.28,.38),lift:clamp(lift,-.18,.18) };
    partWidth.value = owner.fit[partChooser.value].width;
    partLift.value = owner.fit[partChooser.value].lift;
    rebuild();
    if (editMode.value === 'garment') {
      workbench.dispatchEvent(new CustomEvent('garment-fit', {detail:{dollId:active.id,garmentId:owner.id,fit:structuredClone(owner.fit)}}));
    }
  }
  editMode.addEventListener('change', () => {
    if (editMode.value !== 'orbit') {
      yaw = 0; pitch = .06;
      note.textContent = '拖动标记推拉部位，也可以用下方的滑杆微调。';
    } else note.textContent = '拖动娃娃，可从各个角度查看。';
    updateEditInputs();
    redraw();
  });
  partChooser.addEventListener('change', () => { updateEditInputs(); redraw(); });
  for (const input of [partWidth,partLift]) input.addEventListener('input', () => changeFit(+partWidth.value,+partLift.value));
  get('studio-part-reset').addEventListener('click', () => changeFit(0,0));

  function onDoll(x,y) {
    if (!screenBounds) return false;
    const box = canvas.getBoundingClientRect();
    const localX = x-box.left, localY = y-box.top;
    return localX >= screenBounds.left-9 && localX <= screenBounds.right+9 &&
      localY >= screenBounds.top-9 && localY <= screenBounds.bottom+9;
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !active) return;
    const edit = Boolean(regions[editMode.value]) && onDoll(event.clientX,event.clientY);
    if (edit && handles.length) {
      const bounds = canvas.getBoundingClientRect();
      const localY = event.clientY-bounds.top;
      const nearest = [...handles].sort((a,b) => Math.abs(a.y-localY)-Math.abs(b.y-localY))[0];
      partChooser.value = nearest.key;
      updateEditInputs();
    }
    drag = { id: event.pointerId,x:event.clientX,y:event.clientY,edit };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('orbiting');
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag) {
      if (event.pointerType !== 'mouse' || !active || reduceMotion.matches || onDoll(event.clientX,event.clientY)) {
        hoverCursor = null;
        return;
      }
      if (hoverCursor) {
        yaw += (event.clientX-hoverCursor.x)*.006;
        pitch = clamp(pitch+(event.clientY-hoverCursor.y)*.003,-.38,.38);
        redraw();
      }
      hoverCursor = {x:event.clientX,y:event.clientY};
      return;
    }
    if (drag.id !== event.pointerId) return;
    if (drag.edit) {
      const fit = currentFit();
      changeFit(fit.width+(event.clientX-drag.x)*.0024,fit.lift-(event.clientY-drag.y)*.0017);
    } else {
      yaw += (event.clientX - drag.x)*.014;
      pitch = clamp(pitch+(event.clientY-drag.y)*.009,-.52,.52);
    }
    drag.x=event.clientX;
    drag.y=event.clientY;
    redraw();
  });
  canvas.addEventListener('pointerleave', () => { hoverCursor = null; });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type, () => {
    drag = null;
    canvas.classList.remove('orbiting');
  });
  function undress(id, announce = true, garmentId = layerChooser.value) {
    const layers = layersFor(id);
    const retained = layers.filter(item => item.id !== garmentId);
    if (retained.length === layers.length) return;
    outfits.set(id,retained);
    if (active?.id === id) {
      rebuild();
      note.textContent = announce ? '娃衣已脱下。' : '娃衣已收好。';
    }
    if (announce) workbench.dispatchEvent(new CustomEvent('doll-undressed', { detail: {dollId:id,garmentId} }));
  }
  get('studio-undress').addEventListener('click', () => {
    if (active) undress(active.id);
  });
  layerChooser.addEventListener('change', () => { rebuild(); updateEditInputs(); });
  get('studio-outer-layer').addEventListener('click', () => {
    if (!active) return;
    const layers = layersFor(active.id);
    const selected = layers.find(item => item.id === layerChooser.value);
    if (!selected) return;
    outfits.set(active.id,[...layers.filter(item => item !== selected),selected]);
    rebuild();
  });
  const savedStatesReady = albumReady.then(() => {
    if (!albumDatabase) return;
    return new Promise(resolve => {
      const request = albumDatabase.transaction('studioStates').objectStore('studioStates').getAll();
      request.onsuccess = () => {
        for (const state of request.result) stateRecords.set(state.id,state);
        if (stateDialog.open) renderStates();
        resolve();
      };
      request.onerror = () => resolve();
    });
  }).catch(() => {});

  async function writeStudioState(action,value) {
    await savedStatesReady;
    if (!albumDatabase) return false;
    return new Promise(resolve => {
      const transaction = albumDatabase.transaction('studioStates','readwrite');
      transaction.objectStore('studioStates')[action](value);
      transaction.oncomplete = () => resolve(true);
      transaction.onabort = transaction.onerror = () => resolve(false);
    }).catch(() => false);
  }

  const packaging = get('studio-packaging');
  const packagedDoll = get('packaging-preview');
  const bagHandle = get('packaging-handle');
  const parcel = packaging.querySelector('.packaging-parcel');
  const bag = parcel.querySelector('.packaging-object');
  const packagingStatus = get('packaging-status');
  const packagingActions = get('packaging-actions');
  const rotatePackage = get('packaging-rotate');
  const cabinetSticker = get('workbench-cabinet');
  const cabinet = get('studio-cabinet');
  const cabinetPreview = get('cabinet-preview-panel');
  let displayedRecord = '';
  let packing = null;
  const outfitsOf = record => record.layers?.length ? record.layers.map(item => item.name).join(' ＋ ') : '娃娃外形';
  const dollForRecord = record => dollProfiles.find(doll => doll.id === record.dollId);
  const statePhotoRequests = new Map();
  const previewTokens = new WeakMap();

  function drawPackagingFilm(cinch = 1) {
    const [back,front,mouth] = bag.querySelectorAll('canvas[aria-hidden]');
    const neckLeft=94+38*cinch,neckRight=225-40*cinch;
    const outline = new Path2D(`M${neckLeft} 12 Q158 ${14+9*cinch} ${neckRight} 12 C197 40 225 52 249 83 C271 117 282 166 286 218 L301 376 Q305 408 286 418 C222 428 104 428 37 419 Q17 416 20 389 L31 215 C34 152 46 109 75 80 Q117 47 ${neckLeft} 12Z`);
    function fill(ctx,path,stops,from,to) {
      const gradient=ctx.createLinearGradient(...from,...to);
      for(const [at,color] of stops)gradient.addColorStop(at,color);
      ctx.fillStyle=gradient;ctx.fill(path);
    }
    function line(ctx,path,width,color) {
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(new Path2D(path));
    }
    // Render at double resolution so the seams remain fine on high density screens.
    function context(canvas,w,h) {
      if(canvas.width!==w*2 || canvas.height!==h*2){canvas.width=w*2;canvas.height=h*2;}
      const ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.scale(2,2);return ctx;
    }
    const rear=context(back,320,440);
    fill(rear,outline,[[0,'#baab9628'],[.08,'#fffdf45c'],[.25,'#fffcf21a'],[.7,'#f5edd60a'],[.94,'#fffefa54'],[1,'#a698842e']],[15,210],[305,210]);
    rear.lineWidth=.8;rear.strokeStyle='#958b7845';rear.stroke(outline);
    const surface=context(front,320,440);surface.save();surface.clip(outline);
    fill(surface,outline,[[0,'#fffef470'],[.07,'#fffef236'],[.22,'#fffdf005'],[.68,'#fffef000'],[.91,'#fffef12c'],[1,'#fffef778']],[15,200],[304,216]);
    fill(surface,new Path2D('M37 135 Q52 104 70 88 Q46 204 45 294 Q37 343 32 391 Q25 256 37 135Z'),[[0,'#ffffff00'],[.45,'#fffefa70'],[1,'#ffffff00']],[24,220],[60,220]);
    fill(surface,new Path2D('M246 91 Q269 137 276 206 L290 378 Q278 325 267 248 Q268 159 246 91Z'),[[0,'#ffffff00'],[.55,'#fffefa65'],[1,'#ffffff00']],[254,250],[292,250]);
    const folds=[
      ['M137 22 C127 50 101 67 83 99 C66 126 59 155 55 183',1.3,'#fffdf6a0'],
      ['M143 24 Q131 62 113 81',.7,'#a89a8036'],
      ['M155 25 Q152 50 142 69',.9,'#fffdf68a'],
      ['M169 24 C183 56 218 72 234 106 Q249 133 253 162',1.2,'#fffef6a0'],
      ['M179 25 Q205 65 226 84',.65,'#a89a8033'],
      ['M34 227 Q42 281 32 350 Q28 379 37 401',.9,'#fffdf370'],
      ['M281 225 Q275 271 287 312 Q293 343 287 384',1.1,'#fffef38a'],
      ['M31 404 Q154 418 292 404',1,'#fffef5a8'],
      ['M33 410 Q156 424 289 411',.65,'#b2a58c55'],
      ['M44 414 Q162 424 276 415',.6,'#fffef4b0'],
      ['M28 386 Q44 395 63 406 M295 383 Q278 396 257 407',.8,'#fffdf181']
    ];
    for(const args of folds)line(surface,...args);
    surface.restore();
    const opening=context(mouth,180,85);
    const cuff=new Path2D('M16 13 C23 7 30 14 38 11 C46 7 52 14 60 11 C71 7 77 14 86 10 C95 7 102 14 110 11 C120 7 126 15 135 11 Q147 7 161 12 C149 31 120 43 105 59 Q100 66 111 71 L132 80 Q111 84 91 73 Q68 84 46 80 L72 66 Q78 61 66 52 C47 37 27 28 16 13Z');
    fill(opening,cuff,[[0,'#fffef76b'],[.45,'#d1c4ab25'],[.66,'#fffef487'],[1,'#e5dbc13b']],[90,6],[90,82]);
    line(opening,'M17 13 C23 7 30 14 38 11 C46 7 52 14 60 11 C71 7 77 14 86 10 C95 7 102 14 110 11 C120 7 126 15 135 11 Q147 7 161 12',.85,'#fffdf6bd');
    for(const x of [30,46,63,81,100,119,138,152]) {
      line(opening,'M'+x+' 14 Q'+(x*.65+32)+' 32 90 64',.8,'#fffef3a0');
      line(opening,'M'+(x+2)+' 16 Q'+(x*.65+34)+' 35 92 64',.45,'#a99a7c29');
    }
  }
  drawPackagingFilm();
  const cordEnds=document.createElement('i');cordEnds.className='drawstring-ends';cordEnds.setAttribute('aria-hidden','true');bagHandle.append(cordEnds);

  function renderSavedDoll(target,record) {
    const doll = dollForRecord(record);
    if (!doll) return;
    const token = {};
    previewTokens.set(target,token);
    let turn = record.yaw ?? -.2;
    let elevation = record.pitch ?? .1;
    let faces;
    let frame = 0;
    function drawPreview() {
      frame = 0;
      if (previewTokens.get(target) !== token || !target.clientWidth) return;
      faces ||= buildDoll(doll,record.layers,false,record.body);
      paint(target,target.getContext('2d'),faces,turn,elevation,false,null,true);
    }
    function redrawPreview() {
      if (!frame) frame = requestAnimationFrame(drawPreview);
    }
    redrawPreview();
    if (record.body?.shape === 'photo' && !cutouts.has(doll.id)) {
      if (!statePhotoRequests.has(doll.id)) {
        statePhotoRequests.set(doll.id,window.photoMesh.prepare(doll).then(result => {
          cutouts.set(doll.id,result);
        }).catch(() => {}).finally(() => statePhotoRequests.delete(doll.id)));
      }
      void statePhotoRequests.get(doll.id).then(() => {
        faces = null;
        redrawPreview();
      });
    }
    return (dx = 0,dy = 0) => {
      turn += dx;
      elevation = clamp(elevation + dy,-1.25,1.25);
      redrawPreview();
    };
  }

  function loadSavedState(record,from) {
    if (!dollForRecord(record)) return;
    settings.set(record.dollId,structuredClone(record.body));
    outfits.set(record.dollId,structuredClone(record.layers));
    yaw = record.yaw;
    pitch = record.pitch;
    editMode.value = 'orbit';
    workbench.dataset.activeDoll = record.dollId;
    workbench.dispatchEvent(new Event('dolls-updated'));
    from.close();
    note.textContent = `已加载「${record.name}」。`;
    studio.scrollIntoView({block:'nearest'});
  }

  function selectCabinetRecord(record) {
    displayedRecord = record.id;
    cabinetPreview.hidden = false;
    get('cabinet-outfit-name').textContent = record.name;
    get('cabinet-outfit-layers').textContent = outfitsOf(record);
    for (const button of get('cabinet-items').querySelectorAll('button')) {
      button.setAttribute('aria-pressed',String(button.dataset.stateId === record.id));
    }
    renderSavedDoll(get('cabinet-preview'),record);
  }
  async function openCabinet() {
    await Promise.all([savedStatesReady,profilesReady]);
    const records = [...stateRecords.values()].filter(record => !record.pendingCabinet && dollForRecord(record)).reverse();
    const shelf = get('cabinet-items');
    shelf.replaceChildren();
    cabinetPreview.hidden = true;
    if (!cabinet.open) cabinet.showModal();
    if (!records.length) {
      shelf.textContent = '还没有搭配档案。把装袋的娃娃放入展示柜后，就能在这里查看。';
      return;
    }
    for (const record of records) {
      const card = document.createElement('button');
      card.type = 'button';
      card.dataset.stateId = record.id;
      card.textContent = `${record.name} · ${dollForRecord(record).name}`;
      card.addEventListener('click',() => selectCabinetRecord(record));
      shelf.append(card);
    }
    selectCabinetRecord(records.find(record => record.id === displayedRecord) || records[0]);
  }
  cabinetSticker.addEventListener('click',() => {
    if (packing) {
      if (packaging.classList.contains('is-ready')) void storeParcel();
      return;
    }
    void openCabinet();
  });
  get('cabinet-close').addEventListener('click',() => cabinet.close());
  get('cabinet-load').addEventListener('click',() => {
    const record = stateRecords.get(displayedRecord);
    if (record) loadSavedState(record,cabinet);
  });
  function showPackaging(record,saved,focusPreview) {
    if (workbench.hidden) return;
    closePackaging();
    packing = {record,saved,focusPreview,gesture:null,storing:false,x:0,y:0,
      turn:record.yaw ?? -.2,pitch:record.pitch ?? .1};
    cabinetSticker.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    packaging.hidden = false;
    workbench.classList.add('is-packaging');
    packagingStatus.textContent = '正在装袋、拉紧束绳…';
    void packaging.offsetWidth;
    packaging.classList.add('is-packing');
    packing.orbit = renderSavedDoll(packagedDoll,record);
    const session=packing,start=performance.now();
    let last=0;
    function tighten(now) {
      if(packing!==session)return;
      const duration=matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 3600;
      const progress=Math.min(1,(now-start)/duration);
      if(now-last>32 || progress===1){
        const t=clamp((progress-.38)/.4,0,1);
        drawPackagingFilm(t*t*(3-2*t));last=now;
      }
      if(progress<1)requestAnimationFrame(tighten);
    }
    drawPackagingFilm(0);requestAnimationFrame(tighten);
  }

  function closePackaging() {
    const gesture = packing?.gesture;
    packing = null;
    if (gesture?.target.hasPointerCapture(gesture.id)) gesture.target.releasePointerCapture(gesture.id);
    packaging.hidden = true;
    workbench.classList.remove('is-packaging');
    packaging.classList.remove('is-packing','is-ready','is-dragging','is-orbiting','is-stowing');
    cabinetSticker.classList.remove('is-drop-target','is-drop-over');
    packagingActions.hidden = true;
    rotatePackage.setAttribute('aria-pressed','false');
    rotatePackage.textContent = '旋转查看';
    bagHandle.disabled = true;
    packagedDoll.tabIndex = -1;
    for (const property of ['--bag-width','--bag-skew','--bag-tilt']) bag.style.removeProperty(property);
    moveParcel(0,0);
    previewTokens.delete(packagedDoll);
  }

  function moveParcel(x,y) {
    parcel.style.setProperty('--parcel-x',x + 'px');
    parcel.style.setProperty('--parcel-y',y + 'px');
  }

  bagHandle.addEventListener('animationend',event => {
    if (event.animationName !== 'packaging-tie' || !packing) return;
    packaging.classList.replace('is-packing','is-ready');
    cabinetSticker.classList.add('is-drop-target');
    packagingActions.hidden = false;
    bagHandle.disabled = false;
    packagedDoll.tabIndex = 0;
    packagingStatus.textContent = '抓住袋身拖动，拖到展示柜贴纸即可收纳。';
    if (packing.focusPreview) packagedDoll.focus({preventScroll:true});
  });

  async function storeParcel() {
    const session = packing;
    if (!session || session.storing || !packaging.classList.contains('is-ready')) return;
    const current = stateRecords.get(session.record.id);
    if (!current || !dollForRecord(current)) {
      closePackaging();
      return;
    }
    session.storing = true;
    get('packaging-store').disabled = true;
    const record = {...current,pendingCabinet:false};
    const saved = await writeStudioState('put',record);
    get('packaging-store').disabled = false;
    session.storing = false;
    if (!dollForRecord(record)) {
      if (packing === session) closePackaging();
      return;
    }
    if (!saved && albumDatabase) {
      if (packing === session) {
        moveParcel(session.x,session.y);
        packagingStatus.textContent = '收纳失败，请再试一次。';
      }
      return;
    }
    stateRecords.set(record.id,record);
    displayedRecord = record.id;
    workbenchStatus.textContent = saved ? `「${record.name}」已收进展示柜。` : '这套搭配已收进本次展示柜，刷新后不会保留。';
    if (packing !== session) return;
    session.storing = true;
    const target = cabinetSticker.getBoundingClientRect();
    const origin = packaging.querySelector('.packaging-stage').getBoundingClientRect();
    const bag = parcel.getBoundingClientRect();
    packaging.classList.remove('is-ready');
    packaging.classList.add('is-stowing');
    cabinetSticker.classList.remove('is-drop-target','is-drop-over');
    moveParcel(target.left + target.width/2 - origin.left - origin.width/2,
      target.top + target.height/2 - (origin.bottom - origin.height*.1 - bag.height/2));
    setTimeout(() => {
      if (packing !== session) return;
      closePackaging();
      if (!workbench.hidden) cabinetSticker.focus({preventScroll:true});
    },reduceMotion.matches ? 0 : 350);
  }

  function overCabinet(x,y) {
    const bounds = cabinetSticker.getBoundingClientRect();
    const padding = 14;
    return x >= bounds.left-padding && x <= bounds.right+padding && y >= bounds.top-padding && y <= bounds.bottom+padding;
  }
  function movePackageWithPointer(event,gesture) {
    const bounds = parcel.getBoundingClientRect();
    const viewport = packaging.getBoundingClientRect();
    const baseLeft = bounds.left-packing.x, baseTop = bounds.top-packing.y;
    const visible = Math.min(110,bounds.width*.55);
    packing.x = clamp(gesture.startX+event.clientX-gesture.x,
      viewport.left+visible-baseLeft-bounds.width,viewport.right-visible-baseLeft);
    packing.y = clamp(gesture.startY+event.clientY-gesture.y,
      viewport.top+70-baseTop-bounds.height,viewport.bottom-90-baseTop);
    moveParcel(packing.x,packing.y);
  }

  function turnPackage(dx,dy) {
    packing.turn += dx;
    packing.pitch = clamp(packing.pitch + dy,-1.25,1.25);
    const side = Math.sin(packing.turn);
    bag.style.setProperty('--bag-width',1-Math.abs(side)*.14);
    bag.style.setProperty('--bag-skew',side*4 + 'deg');
    bag.style.setProperty('--bag-tilt',side*4 + packing.pitch*5 + 'deg');
    packing.orbit?.(dx,dy);
  }
  bag.addEventListener('pointerdown',event => {
    if (event.button !== 0 || !packing || packing.gesture || packing.storing || !packaging.classList.contains('is-ready')) return;
    const carrying = !packing.rotating || Boolean(event.target.closest('#packaging-handle'));
    packing.gesture = {id:event.pointerId,x:event.clientX,y:event.clientY,target:bag,carrying,
      startX:packing.x,startY:packing.y};
    bag.setPointerCapture(event.pointerId);
    packaging.classList.add(carrying ? 'is-dragging' : 'is-orbiting');
  });
  bag.addEventListener('pointermove',event => {
    const gesture = packing?.gesture;
    if (!gesture || gesture.id !== event.pointerId) return;
    const x = event.clientX - gesture.x;
    const y = event.clientY - gesture.y;
    if (gesture.carrying) {
      movePackageWithPointer(event,gesture);
      cabinetSticker.classList.toggle('is-drop-over',overCabinet(event.clientX,event.clientY));
    } else {
      turnPackage(x*.013,-y*.009);
      gesture.x = event.clientX;
      gesture.y = event.clientY;
    }
  });
  function endGesture(event) {
    const gesture = packing?.gesture;
    if (gesture?.id !== event.pointerId) return;
    packing.gesture = null;
    packaging.classList.remove('is-dragging','is-orbiting');
    cabinetSticker.classList.remove('is-drop-over');
    if (gesture.carrying && event.type === 'pointerup' && overCabinet(event.clientX,event.clientY)) {
      void storeParcel();
    }
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) bag.addEventListener(type,endGesture);
  rotatePackage.addEventListener('click',() => {
    if (!packing || packing.storing) return;
    packing.rotating = !packing.rotating;
    rotatePackage.setAttribute('aria-pressed',String(packing.rotating));
    rotatePackage.textContent = packing.rotating ? '移动娃娃' : '旋转查看';
    packagingStatus.textContent = packing.rotating ? '拖动袋身，从不同角度查看。' : '抓住袋身拖动，拖到展示柜贴纸即可收纳。';
  });
  packagedDoll.addEventListener('keydown',event => {
    const steps = {ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,.15],ArrowDown:[0,-.15]};
    if (!packing || !steps[event.key]) return;
    event.preventDefault();
    turnPackage(...steps[event.key]);
  });
  window.addEventListener('resize',() => packing?.orbit?.());
  window.addEventListener('hashchange',() => { if (location.hash !== '#workbench') closePackaging(); });
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && packing && !document.querySelector('dialog[open]')) postponePackaging();
  });
  function postponePackaging() {
    if (!packing || packing.storing) return;
    const saved = packing.saved;
    closePackaging();
    note.textContent = saved ? '状态已保存，可在试穿历史继续装袋。' : '状态暂存在本次试穿历史。';
    if (!studio.hidden) saveOutfit.focus({preventScroll:true});
  }
  get('packaging-later').addEventListener('click',postponePackaging);
  get('packaging-store').addEventListener('click',storeParcel);
  bagHandle.addEventListener('click',event => { if (event.detail === 0) void storeParcel(); });

  function renderStates() {
    const list = get('studio-state-list');
    list.replaceChildren();
    if (!active) return;
    const records = [...stateRecords.values()].filter(record => record.dollId === active.id).reverse();
    if (!records.length) {
      const empty = document.createElement('p');
      empty.textContent = '还没有保存的状态。';
      list.append(empty);
    }
    for (const record of records) {
      const item = document.createElement('div');
      const label = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = record.name;
      title.title = '双击编辑名字';
      const details = document.createElement('small');
      details.textContent = record.pendingCabinet ? `${outfitsOf(record)} · 待收纳` : outfitsOf(record);
      label.append(title,details);
      const load = document.createElement('button');
      load.type = 'button';
      load.textContent = '加载状态';
      load.addEventListener('click', () => loadSavedState(record,stateDialog));
      const actions = document.createElement('div');
      actions.className = 'studio-history-actions';
      const resume = document.createElement('button');
      resume.type = 'button';
      resume.textContent = '继续装袋';
      resume.hidden = !record.pendingCabinet;
      resume.addEventListener('click',event => {
        stateDialog.close();
        showPackaging(record,Boolean(albumDatabase),event.detail === 0);
      });
      const rename = document.createElement('button');
      rename.type = 'button';
      rename.textContent = '改名';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '删除';
      remove.className = 'archive-delete';
      function editName() {
        if (label.querySelector('form')) return;
        const form = document.createElement('form');
        const input = document.createElement('input');
        input.maxLength = 40;
        input.required = true;
        input.value = record.name;
        input.setAttribute('aria-label','试穿状态名称');
        const save = document.createElement('button');
        save.textContent = '保存';
        const cancel = document.createElement('button');
        cancel.type = 'button';
        cancel.textContent = '取消';
        cancel.addEventListener('click',renderStates);
        form.append(input,save,cancel);
        title.replaceWith(form);
        input.focus();
        input.select();
        form.addEventListener('submit',async event => {
          event.preventDefault();
          const name = input.value.trim();
          if (!name || save.disabled) return;
          save.disabled = remove.disabled = load.disabled = resume.disabled = cancel.disabled = true;
          const revised = { ...record,name };
          const saved = await writeStudioState('put',revised);
          if (saved || !albumDatabase) stateRecords.set(record.id,revised);
          get('studio-state-status').textContent = saved || !albumDatabase ? '状态名称已修改。' : '保存失败，请重试。';
          renderStates();
        });
      }
      title.addEventListener('dblclick',editName);
      rename.addEventListener('click',editName);
      remove.addEventListener('click',async () => {
        if (!confirm(`删除试穿历史「${record.name}」？`)) return;
        remove.disabled = rename.disabled = load.disabled = resume.disabled = true;
        const saved = await writeStudioState('delete',record.id);
        if (saved || !albumDatabase) {
          stateRecords.delete(record.id);
          if (packing?.record.id === record.id) closePackaging();
        }
        get('studio-state-status').textContent = saved || !albumDatabase ? '历史状态已删除。' : '删除失败，请重试。';
        renderStates();
      });
      actions.append(load,resume,rename,remove);
      item.append(label,actions);
      list.append(item);
    }
  }
  get('open-studio-states').addEventListener('click', () => {
    if (!active) return;
    get('studio-state-status').textContent = '';
    renderStates();
    stateDialog.showModal();
  });
  get('studio-states-close').addEventListener('click', () => stateDialog.close());
  const saveOutfit = get('save-studio-outfit');
  saveOutfit.addEventListener('click', async event => {
    if (!active || saveOutfit.disabled) return;
    const namePrefix = active.name.slice(0,26) + ' · 试穿搭配 ';
    const state = {
      id:crypto.randomUUID?.() || 'studio-' + Date.now() + '-' + Math.random(),
      dollId:active.id,body:structuredClone(settings.get(active.id)),
      layers:structuredClone(layersFor(active.id)),yaw,pitch,pendingCabinet:true
    };
    saveOutfit.disabled = true;
    await savedStatesReady;
    if (!dollForRecord(state)) {
      saveOutfit.disabled = false;
      return;
    }
    const names = new Set([...stateRecords.values()].filter(record => record.dollId === state.dollId).map(record => record.name));
    let number = names.size + 1;
    while (names.has(namePrefix + number)) number++;
    state.name = namePrefix + number;
    stateRecords.set(state.id,state);
    const saved = await writeStudioState('put',state);
    saveOutfit.disabled = false;
    if (stateDialog.open) renderStates();
    if (active?.id === state.dollId && dollForRecord(state)) showPackaging(state,saved,event.detail === 0);
  });
  if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(canvas);
  else window.addEventListener('resize',redraw);
  workbench.addEventListener('dolls-updated',refresh);
  workbench.addEventListener('doll-deleted',event => {
    if (packing?.record.dollId === event.detail) closePackaging();
    for (const [id,record] of stateRecords) if (record.dollId === event.detail) stateRecords.delete(id);
    settings.delete(event.detail);
    outfits.delete(event.detail);
  });
  refresh();

  function box(faces,x,y,z,width,height,depth,color,material='detail') {
    const points = [];
    for (const py of [-1,1]) for (const pz of [-1,1]) for (const px of [-1,1]) {
      points.push([x+px*width/2,y+py*height/2,z+pz*depth/2]);
    }
    const center = [x,y,z];
    for (const [a,b,c,d] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]) {
      triangle(points[a],points[b],points[c],color,material,faces,center);
      triangle(points[a],points[c],points[d],color,material,faces,center);
    }
  }
  function roundedBox(faces,x,y,z,width,height,depth,color,material,radius) {
    const center = [x,y,z];
    const half = [width/2,height/2,depth/2];
    const bevel = Math.min(radius,...half);
    const core = half.map(value => value-bevel);
    function offset(point) {
      return point.map((value,axis) => value-clamp(value,-core[axis],core[axis]));
    }
    for (const axis of [0,1,2]) for (const side of [-1,1]) {
      const across = (axis+1)%3, down = (axis+2)%3;
      function positions(dimension) {
        return [-half[dimension],-half[dimension]+bevel*.3,-core[dimension],
          core[dimension],half[dimension]-bevel*.3,half[dimension]];
      }
      const columns = positions(across), rows = positions(down);
      mesh(5,5,(u,v) => {
        const probe = [];
        probe[axis] = side*half[axis];
        probe[across] = columns[Math.round(u*5)];
        probe[down] = rows[Math.round(v*5)];
        const edge = offset(probe), length = Math.hypot(...edge);
        return probe.map((value,index) => center[index]+value-edge[index]+bevel*edge[index]/length);
      },color,material,faces,center,point => {
        const edge = offset(point.map((value,index) => value-center[index]));
        const length = Math.hypot(...edge);
        return edge.map(value => value/length);
      });
    }
  }
  const roomFurniture = new Map();
  const roomPhotos = new Map();
  const roomFrames = new WeakMap();
  const roomDisplays = new Map();
  const roomSupports = {
    bed:{pose:'lie',angle:270,scale:.42,slots:[[0,.71,0]]},
    crib:{pose:'lie',angle:270,scale:.37,slots:[[0,.71,0]]},
    sofa:{pose:'sit',angle:0,scale:.37,slots:[[-.44,.62,.13],[.44,.62,.13]]},
    chair:{pose:'sit',angle:0,scale:.30,slots:[[0,.71,.02]]},
    desk:{pose:'sit',angle:180,scale:.33,slots:[[-.34,.46,.57]]}
  };

  function buildRoomFurniture(type) {
    if (roomFurniture.has(type)) return roomFurniture.get(type);
    const faces = [];
    const oak = [158,113,76], cream = [232,208,168];
    let view = { width:2.72,height:2.08 };
    if (type === 'crib' || type === 'bed') {
      const crib = type === 'crib';
      const frame = crib ? [134,161,168] : [165,115,65];
      const quilt = crib ? [207,153,158] : [164,171,186];
      for (const x of [-.88,.88]) for (const z of [-.43,.43]) {
        roundedBox(faces,x,.47,z,.10,.94,.10,frame,'wood',.014);
      }
      roundedBox(faces,0,.38,0,1.93,.16,1.01,frame,'wood',.025);
      roundedBox(faces,0,.52,0,1.76,.19,.9,cream,'cotton',.044);
      roundedBox(faces,-.21,.64,0,1.29,.1,.91,quilt,'linen',.027);
      for (let x=-.72;x<.36;x+=.15) box(faces,x,.698,0,.027,.012,.89,quilt.map(v=>v*.87),'cotton');
      for (const z of [-.22,.22]) ellipsoid(faces,[.59,.675,z],[.27,.12,.2],cream,'linen',0,14);
      for (const x of [-.92,.92]) {
        const top = x > 0 ? 1.24 : .96;
        if (crib) {
          for (let z=-.39;z<=.42;z+=.13) roundedBox(faces,x,(top+.45)/2,z,.07,top-.45,.055,frame,'wood',.012);
        } else {
          roundedBox(faces,x,(top+.42)/2,0,.10,top-.42,.95,frame,'wicker',.033);
          for (let y=.46;y<top;y+=.048) box(faces,x,y,0,.117,.019,.94,[188,140,82],'wicker');
        }
        roundedBox(faces,x,top,0,.115,.08,1.02,frame,'wood',.022);
      }
      if (crib) for (const z of [-.48,.48]) {
        for (let x=-.78;x<.9;x+=.145) roundedBox(faces,x,.69,z,.063,.49,.065,frame,'wood',.012);
        roundedBox(faces,0,.955,z,1.89,.075,.095,frame,'wood',.019);
      }
      view = { width:2.73,height:1.92 };
    } else if (type === 'lamp') {
      for (const x of [-.33,.33]) for (const z of [-.3,.3]) roundedBox(faces,x,.34,z,.065,.68,.07,oak,'wood',.012);
      roundedBox(faces,0,.71,0,.86,.10,.77,oak,'wood',.021);
      ellipsoid(faces,[0,.807,0],[.21,.045,.19],[146,107,73]);
      box(faces,0,1.04,0,.045,.46,.045,[118,89,58]);
      mesh(8,48,(u,v) => {
        const a = u*2*MathPI, radius = .31-v*.13;
        return [Math.cos(a)*radius,1.15+v*.34,Math.sin(a)*radius];
      },cream,'linen',faces,[0,1.33,0]);
      for (const [y,r] of [[1.15,.31],[1.49,.18]]) {
        mesh(6,48,(u,v) => {
          const a=u*2*MathPI,b=v*2*MathPI,edge=r+.008*Math.cos(b);
          return [Math.cos(a)*edge,y+.008*Math.sin(b),Math.sin(a)*edge];
        },[219,193,151],'cotton',faces,[0,y,0]);
      }
      view = { width:1.7,height:1.9 };
    } else if (type === 'rug') {
      roundedBox(faces,0,.025,0,2.02,.045,1.37,[166,127,103],'linen',.013);
      for (let x=0;x<5;x++) for (let z=0;z<3;z++) {
        const tones = [[216,173,154],[170,186,158],[225,194,139],[200,184,196]];
        box(faces,(x-2)*.382,.051,(z-1)*.41,.379,.011,.405,tones[(x+z*2)%4],'linen');
      }
      view = { width:2.8,height:1.02 };
    } else if (type === 'sofa') {
      const honey = [194,132,81];
      for (const x of [-.81,.81]) for (const z of [-.34,.34]) box(faces,x,.09,z,.12,.18,.12,oak);
      roundedBox(faces,0,.33,0,1.91,.39,.93,honey,'velvet',.095);
      ellipsoid(faces,[0,.83,-.36],[1.02,.49,.2],honey,'velvet',0,24);
      for (const x of [-.91,.91]) ellipsoid(faces,[x,.56,.04],[.22,.31,.55],honey,'velvet',0,24);
      for (const x of [-.42,.42]) roundedBox(faces,x,.53,.13,.84,.17,.76,[217,159,105],'velvet',.072);
      ellipsoid(faces,[-.47,.71,-.12],[.26,.25,.13],[143,183,186],'cotton',.25);
      ellipsoid(faces,[.49,.67,-.06],[.25,.23,.14],[216,151,157],'cotton',-.28);
    } else if (type === 'hutch') {
      const blue = [125,151,171];
      roundedBox(faces,0,.77,-.23,1.18,1.54,.11,blue,'wood',.018);
      for (const x of [-.56,0,.56]) roundedBox(faces,x,.84,0,.075,1.45,.46,blue,'wood',.016);
      for (const y of [.29,.70,1.12,1.56]) roundedBox(faces,0,y,0,1.25,.065,.49,blue,'wood',.018);
      roundedBox(faces,0,.15,0,1.14,.28,.46,[112,135,156],'wood',.025);
      for (const x of [-.3,.3]) ellipsoid(faces,[x,.15,.26],[.038,.032,.023],[208,180,119],'detail',0,8);
      for (const [x,y,color] of [[-.38,.43,cream],[.25,.85,[207,169,129]],[.43,1.25,cream],[-.27,1.26,[170,106,87]]]) {
        ellipsoid(faces,[x,y,.02],[.098,.13,.085],color,'detail',0,9);
        box(faces,x,y+.105,.02,.115,.055,.095,color);
      }
      view = { width:1.9,height:2.13 };
    } else if (type === 'desk' || type === 'table') {
      const desk = type === 'desk';
      const top = desk ? 1.02 : .71;
      const finish = desk ? [149,113,89] : [224,199,165];
      for (const x of [-.67,.67]) for (const z of [-.3,.3]) roundedBox(faces,x,top/2,z,.095,top,.085,finish,'wood',.016);
      roundedBox(faces,0,top,0,1.59,.12,.78,finish,'wood',.025);
      if (desk) {
        box(faces,.53,.44,0,.42,.84,.59,cream);
        for (const y of [.21,.47,.73]) {
          box(faces,.53,y,.32,.37,.21,.055,[222,208,177]);
          ellipsoid(faces,[.53,y,.36],[.034,.02,.025],oak,'detail',0,8);
        }
        box(faces,-.34,1.11,-.14,.29,.035,.18,[119,104,92]);
        box(faces,-.34,1.28,-.14,.045,.31,.04,[119,104,92]);
        box(faces,-.34,1.40,-.12,.51,.33,.075,[91,82,75]);
        box(faces,-.34,1.40,-.078,.43,.25,.016,[150,172,178]);
      } else {
        for (const [x,y,color] of [[-.32,.79,[154,108,101]],[-.31,.83,cream],[.03,.79,[122,148,157]]]) {
          box(faces,x,y,.01,.29,.04,.21,color);
        }
        ellipsoid(faces,[.45,.89,0],[.12,.12,.12],[211,188,147],'detail',0,10);
        for (const x of [.40,.47,.53]) {
          box(faces,x,1.04,0,.02,.23,.016,[120,147,93]);
          ellipsoid(faces,[x,1.16,0],[.051,.04,.044],cream,'detail',0,7);
        }
      }
    } else if (type === 'chair') {
      const sage = [136,157,145];
      for (const x of [-.26,.26]) for (const z of [-.23,.23]) roundedBox(faces,x,.34,z,.065,.68,.064,oak,'wood',.012);
      for (const x of [-.26,.26]) roundedBox(faces,x,.92,-.23,.064,.62,.064,oak,'wood',.012);
      roundedBox(faces,0,.65,0,.65,.10,.58,sage,'linen',.037);
      roundedBox(faces,0,1.11,-.23,.59,.25,.07,sage,'wood',.026);
      view = { width:1.2,height:1.76 };
    } else if (type === 'basket') {
      const wicker = [176,136,81];
      ellipsoid(faces,[0,.038,0],[.32,.044,.245],[159,114,65],'wicker',0,48);
      const circumference = (a,y,r) => [r*Math.cos(a),y,.77*r*Math.sin(a)];
      const basketRadius = y => .30+y*.19;
      for (const wall of [0,.016]) {
        mesh(12,64,(u,v) => {
          const y = .045+v*.435;
          return circumference(u*2*MathPI,y,basketRadius(y)-wall);
        },wall ? [148,109,69] : wicker,'wicker',faces,[0,.25,0]);
      }
      for (let i=0;i<12;i++) {
        const y = .061+i*.038, rim = i === 11;
        mesh(8,96,(u,v) => {
          const a = u*2*MathPI, b = v*2*MathPI;
          const reed = rim ? .026 : .015;
          const braid = rim ? 0 : .006*Math.sin(a*24+i*MathPI);
          return circumference(a,y+reed*Math.sin(b),basketRadius(y)+braid+reed*Math.cos(b));
        },rim || i%2 ? [199,158,101] : [181,136,82],'wicker',faces,[0,y,0]);
      }
      view = { width:1.12,height:.85 };
    } else if (type === 'playmat') {
      const colors = [[221,152,102],[222,191,103],[143,183,163],[146,174,199],[180,153,186]];
      for (let x=0;x<4;x++) for (let z=0;z<3;z++) {
        const px = (x-1.5)*.43, pz = (z-1)*.43;
        const color = colors[(x+2*z)%colors.length];
        box(faces,px,.035,pz,.422,.07,.422,color,'linen');
        if (x<3) box(faces,px+.219,.037,pz,.08,.072,.12,color);
        if (z<2) box(faces,px,.038,pz+.219,.12,.073,.08,color);
        ellipsoid(faces,[px,.071,pz],[.088,.007,.088],colors[(x+2*z+2)%colors.length],'cotton',0,9);
      }
      view = { width:2.37,height:.91 };
    } else {
      const wall = [223,203,163], trim = [244,220,173], roof = [158,100,82], blue = [115,151,156];
      box(faces,0,.57,0,1.46,1.11,.93,wall,'linen');
      for (const z of [-.49,.49]) {
        const ends = [[-.76,1.11,z],[.76,1.11,z],[0,1.68,z]];
        triangle(...ends,roof,'detail',faces,[0,1.13,0]);
      }
      const ridge = [[0,1.69,-.58],[0,1.69,.58]];
      for (const side of [-1,1]) {
        const tip = [side*.83,1.09,-.58], near = [side*.83,1.09,.58];
        triangle(ridge[0],ridge[1],tip,roof,'linen',faces,[0,1.02,0]);
        triangle(ridge[1],near,tip,roof,'linen',faces,[0,1.02,0]);
      }
      box(faces,-.27,.31,.479,.34,.62,.045,blue);
      box(faces,.34,.72,.48,.39,.38,.044,trim);
      box(faces,.34,.72,.51,.3,.29,.018,[160,177,174]);
      box(faces,.34,.72,.524,.027,.3,.012,trim);
      box(faces,.34,.72,.527,.31,.026,.013,trim);
      box(faces,-.05,.73,-.48,.37,.32,.032,trim);
      box(faces,-.05,.73,-.504,.29,.24,.02,[155,170,163]);
      view = { width:2.35,height:2.04 };
    }
    const model = { faces,view:{...view,grounded:true} };
    roomFurniture.set(type,model);
    return model;
  }

  async function roomDollModel(doll,pose,typing = 0) {
    const body = settings.get(doll.id) || {shape:doll.id === importedBear.id ? 'bear' : 'photo',width:1,depth:1};
    if (body.shape === 'photo' && !cutouts.has(doll.id)) {
      if (!roomPhotos.has(doll.id)) {
        roomPhotos.set(doll.id,window.photoMesh.prepare(doll).then(pictures => {
          cutouts.set(doll.id,pictures);
        }).catch(() => roomPhotos.delete(doll.id)));
      }
      await roomPhotos.get(doll.id);
    }
    let faces = buildDoll(doll,layersFor(doll.id),false,body,pose === 'sit',typing);
    if (pose === 'sit' && body.shape === 'photo' && cutouts.has(doll.id)) {
      const seated = ([x,y,z]) => {
        const knee = Math.max(0,.85-y);
        return [x,y-.27+knee*.77,z+knee*.93];
      };
      faces = faces.map(face => ({...face,a:seated(face.a),b:seated(face.b),c:seated(face.c)}));
    }
    return { faces,view:{width:2.72,height:3.06,grounded:true} };
  }

  function tiltRoomModel(faces,degrees) {
    if (!degrees) return faces;
    const radians = degrees*MathPI/180, cos = Math.cos(radians), sin = Math.sin(radians);
    const rotate = ([x,y,z]) => [x,y*cos-z*sin,y*sin+z*cos];
    let floor = Infinity;
    const turning = faces.map(face => {
      const a = rotate(face.a), b = rotate(face.b), c = rotate(face.c);
      floor = Math.min(floor,a[1],b[1],c[1]);
      return {...face,a,b,c,n:rotate(face.n),smooth:face.smooth?.map(rotate)};
    });
    for (const face of turning) for (const vertex of [face.a,face.b,face.c]) vertex[1] -= floor;
    return turning;
  }

  async function furnishWithDolls(faces,subject,support,models) {
    const combined = [...faces];
    if (subject.type === 'desk' && subject.occupants.length) {
      const wood = [189,155,117];
      const typing = subject.occupants[0].typing;
      for (const x of [-.53,-.15]) for (const z of [.40,.74]) box(combined,x,.22,z,.055,.44,.055,wood,'wood');
      roundedBox(combined,-.34,.44,.57,.49,.075,.44,wood,'wood',.023);
      box(combined,-.34,1.4,-.062,.427,.25,.012,[126,197,222]);
      box(combined,-.40,1.43,-.052,.17,.106,.008,[220,240,227]);
      box(combined,typing === -1 ? -.43 : -.28,1.345,-.052,.19,.025,.008,[228,241,244]);
      roundedBox(combined,-.34,1.09,.27,.37,.027,.12,[100,106,104],'detail',.011);
    }
    for (const entry of subject.occupants) {
      const slot = support.slots[entry.slot];
      if (!slot) continue;
      const key = entry.doll.id + ':' + entry.pose + ':' + entry.typing;
      if (!models.has(key)) models.set(key,roomDollModel(entry.doll,entry.pose,entry.typing));
      const model = await models.get(key);
      const posed = tiltRoomModel(model.faces,entry.tilt);
      const radians = entry.angle*MathPI/180, cos = Math.cos(radians), sin = Math.sin(radians);
      const rotate = ([x,y,z]) => [x*cos+z*sin,y,z*cos-x*sin];
      let near = Infinity, far = -Infinity;
      if (Math.abs(entry.tilt) > 35) {
        for (const face of posed) for (const vertex of [face.a,face.b,face.c]) {
          near = Math.min(near,vertex[2]);
          far = Math.max(far,vertex[2]);
        }
      }
      const depthCenter = Number.isFinite(near) ? (near+far)/2 : 0;
      const scale = support.scale*clamp(entry.scale/100,.55,1.14);
      const place = ([x,y,z]) => rotate([x,y,z-depthCenter]).map((value,axis) => slot[axis]+value*scale);
      for (const face of posed) {
        combined.push({...face,a:place(face.a),b:place(face.b),c:place(face.c),
          n:rotate(face.n),smooth:face.smooth?.map(rotate),occupant:entry.id});
      }
    }
    return combined;
  }

  function photoReliefModel(asset) {
    if (roomPhotos.has(asset.id)) return roomPhotos.get(asset.id);
    const promise = window.photoMesh.roomRelief(asset.url);
    roomPhotos.set(asset.id,promise);
    return promise;
  }

  function bedroomDisplay(room,exhibit) {
    if (exhibit) return arrangedRoomDisplay(exhibit);
    if (roomDisplays.has(room)) return roomDisplays.get(room);
    const image = document.querySelector('#room-stage .room-background');
    const model = image.decode().then(() => {
      const floral = room === '2';
      const faces = [];
      const halfWidth = 1.82, halfDepth = 1.14, height = 2.22;
      const oak = floral ? [149,98,59] : [191,143,104];
      const trim = floral ? [202,168,125] : [227,207,178];
      function shell(bounds, color, axis, inward) {
        const sides = [];
        box(sides,...bounds,color,'linen');
        faces.push(...sides.filter(face => face.n[axis] !== inward));
      }
      shell([0,-.08,0,3.76,.16,2.40],oak,1,1);
      shell([0,height/2,-1.18,3.74,height,.08],trim,2,1);
      shell([1.86,height/2,.02,.08,height,2.32],trim,0,-1);

      function panel(corners, source, n) {
        const texturePoints = source.map(([x,y]) => [x*image.naturalWidth/1122, y*image.naturalHeight/1402]);
        const at = ([a,b,c,d], u, v) =>
          a.map((start,i) => (start*(1-u)+b[i]*u)*(1-v) + (d[i]*(1-u)+c[i]*u)*v);
        const grid = 8;
        for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) {
          const coordinates = [[x,y],[x+1,y],[x+1,y+1],[x,y+1]];
          const points = coordinates.map(([u,v]) => at(corners,u/grid,v/grid));
          const uv = coordinates.map(([u,v]) => at(texturePoints,u/grid,v/grid));
          for (const [a,b,c] of [[0,1,2],[0,2,3]]) {
            faces.push({ a:points[a], b:points[b], c:points[c], texture:image, uv:[uv[a],uv[b],uv[c]], n });
          }
        }
      }

      panel([[-halfWidth,height,-1.137],[halfWidth,height,-1.137],[halfWidth,0,-1.137],[-halfWidth,0,-1.137]],
        floral ? [[42,742],[910,742],[910,1206],[42,1206]] : [[274,58],[1064,58],[1064,516],[274,516]], [0,0,1]);
      panel([[1.817,height,-halfDepth],[1.817,height,halfDepth],[1.817,0,halfDepth],[1.817,0,-halfDepth]],
        floral ? [[911,741],[1120,703],[1120,1285],[911,1205]] : [[126,91],[260,118],[260,484],[126,535]], [-1,0,0]);
      panel([[-halfWidth,.003,-halfDepth],[halfWidth,.003,-halfDepth],[halfWidth,.003,halfDepth],[-halfWidth,.003,halfDepth]],
        floral ? [[61,1212],[1036,1252],[1097,1398],[26,1398]] : [[159,520],[1064,520],[1101,697],[17,697]], [0,1,0]);
      box(faces,0,height+.014,-1.17,3.76,.045,.11,trim);
      box(faces,1.86,height+.014,.01,.11,.045,2.38,trim);

      const shellFaces = [...faces];
      const furniture = [
        [floral ? 'bed' : 'crib', -.91, -.31, .75],
        ['lamp', .41, -.72, .66],
        ['rug', .26, .51, .76]
      ];
      for (const [type,x,z,scale] of furniture) {
        for (const face of buildRoomFurniture(type).faces) {
          const place = ([px,py,pz]) => [x+px*scale,.008+py*scale,z+pz*scale];
          faces.push({ ...face,a:place(face.a),b:place(face.b),c:place(face.c) });
        }
      }
      return { faces, shellFaces, view:{width:5.15,height:3.63}, elevation:.37 };
    });
    roomDisplays.set(room,model);
    return model;
  }

  async function arrangedRoomDisplay(entry) {
    const scene = await window.journalRooms.resolveExhibit(entry);
    const base = await bedroomDisplay(scene.room === '2' ? '2' : '1');
    const faces = base.shellFaces.map(face => ({...face}));
    if (scene.background) {
      const image = new Image(); image.src = scene.background; await image.decode();
      const wall = [[-1.82,2.22,-1.135],[1.82,2.22,-1.135],[1.82,0,-1.135],[-1.82,0,-1.135]];
      const uv = [[0,0],[image.naturalWidth,0],[image.naturalWidth,image.naturalHeight],[0,image.naturalHeight]];
      for (const ids of [[0,1,2],[0,2,3]]) faces.push({a:wall[ids[0]],b:wall[ids[1]],c:wall[ids[2]],n:[0,0,1],texture:image,uv:ids.map(i=>uv[i])});
    }
    const layout = scene.layout;
    for (const item of layout) {
      if (item.supportId && layout.some(host=>host.id===item.supportId && roomSupports[host.type])) continue;
      if (item.type==='doll' && !item.doll || item.type==='custom' && !item.asset) continue;
      const model = item.type==='doll' ? await roomDollModel(item.doll,item.pose)
        : item.type==='custom' ? await photoReliefModel(item.asset) : buildRoomFurniture(item.type);
      const support = roomSupports[item.type];
      const occupants = support ? layout.filter(d=>d.supportId===item.id && d.doll).map(d=>({id:d.id,doll:d.doll,slot:d.seat,pose:d.pose,tilt:d.tilt||0,angle:d.angle||0,scale:d.scale||100,typing:0})) : [];
      const joined = occupants.length ? await furnishWithDolls(model.faces,{...item,occupants},support,new Map()) : model.faces;
      const posed = tiltRoomModel(joined,item.tilt);
      const scale = (item.scale ?? 100)/100*(item.type==='doll' ? .49 : .67);
      const x = (item.x-50)/50*1.42;
      const z = Math.max(-.85,Math.min(.9,(item.y-scene.floor)/(100-scene.floor)*1.75-.85));
      const angle = (item.angle ?? ({1:180,2:90})[item.view] ?? 0)*MathPI/180;
      const cos=Math.cos(angle), sin=Math.sin(angle);
      const rotate=([x,y,z])=>[x*cos+z*sin,y,z*cos-x*sin];
      const place=v=>rotate(v).map((n,i)=>n*scale+[x,.012,z][i]);
      for (const face of posed) faces.push({...face,a:place(face.a),b:place(face.b),c:place(face.c),n:rotate(face.n),smooth:face.smooth?.map(rotate)});
    }
    return {faces,view:base.view,elevation:.37};
  }

  function placeRoomModel(element, subject, angle, elevation) {
    const old = roomFrames.get(element);
    const key = (subject.exhibit ? subject.bedroom+':'+subject.exhibit.revision : subject.bedroom) || subject.doll?.id || subject.asset?.id || subject.type;
    const model = old?.key === key && old.pose === subject.pose ? old.model
      : subject.bedroom ? bedroomDisplay(subject.bedroom,subject.exhibit)
      : subject.doll ? roomDollModel(subject.doll,subject.pose)
      : subject.asset ? photoReliefModel(subject.asset) : Promise.resolve(buildRoomFurniture(subject.type));
    const latest = {key,pose:subject.pose,model,occupants:old?.key === key ? old.occupants : new Map()};
    roomFrames.set(element,latest);
    model.then(async result => {
      if (!result || latest !== roomFrames.get(element)) return;
      const support = roomSupports[subject.type];
      const joined = support && subject.occupants?.length
        ? await furnishWithDolls(result.faces,subject,support,latest.occupants) : result.faces;
      const faces = tiltRoomModel(joined,subject.tilt);
      requestAnimationFrame(() => {
        if (element.isConnected && latest === roomFrames.get(element)) {
          const view = subject.bedroom ? result.view : {...result.view,grounded:true,slots:support?.slots};
          const camera = elevation ?? result.elevation ?? (subject.doll ? .26+Math.abs(subject.tilt || 0)*.003 : .26);
          const drawing = paint(element,element.getContext('2d'),faces,angle*MathPI/180,camera,false,view,Boolean(subject.bedroom));
          if (subject.doll && drawing) {
            element.dataset.modelTop = drawing.top/element.getBoundingClientRect().height;
            element.dispatchEvent(new Event('room-model-drawn',{bubbles:true}));
          }
          if (support && drawing) {
            element.dispatchEvent(new CustomEvent('room-furniture-drawn',{bubbles:true,
              detail:{slots:drawing.slots,occupants:drawing.occupants}}));
          }
        }
      });
    }).catch(() => {});
  }

  window.dollStudio = {
    placeRoomModel,
    roomSupport: type => roomSupports[type],
    undress,
    dress(doll, garment, focus = false) {
      const layers = [...layersFor(doll.id)];
      const entry = { ...garment, id:garment.id || garment.type + '-' + garment.name,
        fit:garment.fit ? structuredClone(garment.fit) : undefined };
      const index = layers.findIndex(item => item.id === entry.id);
      if (index < 0) layers.push(entry);
      else layers[index] = entry;
      outfits.set(doll.id,layers);
      workbench.dataset.activeDoll = doll.id;
      select(doll.id);
      layerChooser.value = entry.id;
      rebuild();
      updateEditInputs();
      if (focus) {
        yaw = -.21; pitch = .09; redraw();
        studio.scrollIntoView({ block: 'nearest' });
        get('doll-studio-title').focus({ preventScroll:true });
      }
      note.textContent = `${doll.name}已穿上${garment.name} · ${materials[garment.material].name}。`;
    },
    preview(element,doll,garment,turn = -.48,elevation = .12,fitToCanvas = true) {
      const context = element.getContext('2d');
      if (!context) return;
      requestAnimationFrame(() => {
        if (element.isConnected) paint(element,context,buildDoll(doll,garment,true),turn,elevation,true,null,fitToCanvas);
      });
    }
  };
})();

