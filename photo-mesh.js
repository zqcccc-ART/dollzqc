(() => {
  const clamp = (n, low, high) => Math.max(low, Math.min(high,n));
  const importedEdges = [
    [1280,1707,'M158 451 Q120 389 161 339 Q222 286 293 301 Q380 306 394 400 Q526 366 689 416 Q699 319 781 324 Q862 327 898 395 Q925 438 900 497 Q961 597 906 763 Q901 786 889 820 Q913 863 892 926 Q876 1008 805 1049 Q818 1146 791 1236 Q762 1324 721 1391 Q652 1426 585 1389 Q561 1366 530 1300 Q479 1368 449 1398 Q391 1426 323 1393 Q280 1357 278 1266 L278 1071 Q199 1048 174 960 Q154 898 175 838 Q124 712 182 545 Q195 508 214 483 Q181 483 158 451Z'],
    [960,1280,'M181 333 Q133 284 161 235 Q193 183 256 187 Q320 184 340 247 Q425 227 564 250 Q563 189 627 182 Q710 179 751 252 Q775 299 733 344 Q759 410 746 497 Q725 592 678 647 Q665 690 650 703 Q669 775 653 873 Q645 947 610 978 Q574 1010 529 991 Q487 974 459 981 Q401 1003 343 984 Q295 972 279 909 Q265 836 273 757 Q237 732 230 667 Q174 608 179 521 Q159 438 210 341Q193 344 181 333Z'],
    [960,1280,'M379 264 Q389 161 426 90 Q453 42 487 47 Q525 47 544 121 Q555 175 513 222 Q568 233 605 291 Q651 365 646 476 L631 548 Q672 569 669 620 Q665 710 622 771 Q601 821 592 872 Q576 958 548 1046 Q532 1111 493 1120 Q450 1122 407 1077 Q373 1013 359 914 L348 811 Q338 750 337 694 Q278 659 273 586 Q263 524 283 443 Q294 324 379 264Z']
  ];

  function canvasFor(width,height) {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    return canvas;
  }

  function applyBackgroundMask(context,width,height) {
    const bitmap = context.getImageData(0,0,width,height);
    const pixels = bitmap.data;
    if (pixels[3] < 28 && pixels[(width-1)*4+3] < 28) return true;
    const palette = [];
    const read = (x,y) => {
      const i = (y*width+x)*4;
      return [pixels[i],pixels[i+1],pixels[i+2]];
    };
    for (const s of [.12,.28,.48,.68,.85]) {
      palette.push(read(1,Math.round(s*(height-1))),read(width-2,Math.round(s*(height-1))));
      palette.push(read(Math.round(s*(width-1)),1),read(Math.round(s*(width-1)),height-2));
    }
    const seen = new Uint8Array(width*height);
    const queue = new Int32Array(width*height);
    let tail = 0;
    function add(x,y) {
      const index = y*width+x;
      if (seen[index]) return;
      seen[index] = 1;
      const color = read(x,y);
      if (!palette.some(ref => Math.abs(color[0]-ref[0])+Math.abs(color[1]-ref[1])+Math.abs(color[2]-ref[2]) < 50)) return;
      pixels[index*4+3] = 0;
      queue[tail++] = index;
    }
    for (let x=0;x<width;x++) { add(x,0); add(x,height-1); }
    for (let y=1;y<height-1;y++) { add(0,y); add(width-1,y); }
    for (let head=0;head<tail;head++) {
      const index=queue[head], x=index%width, y=Math.floor(index/width);
      if (x>0) add(x-1,y);
      if (x<width-1) add(x+1,y);
      if (y>0) add(x,y-1);
      if (y<height-1) add(x,y+1);
    }
    if (tail < width*height*.28 || tail > width*height*.82 ||
        pixels[(Math.floor(height*.53)*width+Math.floor(width/2))*4+3] < 80) return false;
    context.putImageData(bitmap,0,0);
    return true;
  }

  function trim(context,width,height) {
    const { data } = context.getImageData(0,0,width,height);
    let minX=width,maxX=-1,minY=height,maxY=-1,occupied=0;
    for (let y=0;y<height;y++) {
      for (let x=0;x<width;x++) {
        if (data[(y*width+x)*4+3] < 88) continue;
        occupied++;
        minX=Math.min(minX,x); maxX=Math.max(maxX,x);
        minY=Math.min(minY,y); maxY=Math.max(maxY,y);
      }
    }
    if (maxX-minX<18 || maxY-minY<32 || occupied<width*height*.12) return null;
    const cropped = canvasFor(maxX-minX+1,maxY-minY+1);
    cropped.getContext('2d').drawImage(context.canvas,-minX,-minY);
    const rows = Array.from({length:cropped.height},(_,row) => {
      let left=cropped.width,right=-1;
      for (let x=0;x<cropped.width;x++) {
        if (data[((row+minY)*width+x+minX)*4+3]<88) continue;
        left=Math.min(left,x); right=x;
      }
      return right<left ? null : [left,right];
    });
    return { image:cropped, rows };
  }

  function cutout(photo, edge) {
    return new Promise(resolve => {
      const source = new Image();
      source.onload = () => {
        try {
          const height = Math.min(source.naturalHeight,480);
          const width = Math.round(source.naturalWidth * height / source.naturalHeight);
          const canvas = canvasFor(width,height);
          const context = canvas.getContext('2d',{willReadFrequently:true});
          if (edge) {
            context.scale(width/edge[0],height/edge[1]);
            context.clip(new Path2D(edge[2]));
            context.setTransform(1,0,0,1,0,0);
          }
          context.drawImage(source,0,0,width,height);
          if (!edge && !applyBackgroundMask(context,width,height)) return resolve(null);
          resolve(trim(context,width,height));
        } catch { resolve(null); }
      };
      source.onerror = () => resolve(null);
      source.src = photo.url;
    });
  }

  async function prepare(doll) {
    const edges = doll.id === 'imported-bear-three-views' ? importedEdges : [];
    const photos = await Promise.all(doll.photos.map((photo,index) => cutout(photo,edges[index])));
    return photos.every(Boolean) ? photos : null;
  }

  function span(photo,v) {
    const middle = clamp(Math.round(v*(photo.rows.length-1)),0,photo.rows.length-1);
    for (let offset=0;offset<photo.rows.length;offset++) {
      const bounds = photo.rows[middle-offset] || photo.rows[middle+offset];
      if (bounds) return [bounds[0],Math.max(bounds[1]+1,bounds[0]+1)];
    }
    return [0,photo.image.width];
  }

  function outline(photos,w,d) {
    const [front,back,side] = photos;
    const height = 2.9;
    const realWidth = clamp(front.image.width / front.image.height * height,1.1,2.48);
    const sideWidth = clamp(side.image.width / side.image.height * height,.75,1.55);
    const rows = 36, columns = 12;
    const faces = [];
    const measurements = [];
    const frontEdge = [], backEdge = [];
    const point = (photo,v,u,frontSide) => {
      const [a,b] = span(photo,v);
      const [sa,sb] = span(side,v);
      const sampleX = a + u*(b-a);
      const half = Math.max(.045,(sb-sa)/side.image.width * sideWidth*.5*d);
      const y = (1-v)*height;
      const x = (sampleX/photo.image.width-.5)*realWidth*w*(frontSide ? 1 : -1);
      const round = .57 + .43 * Math.sqrt(Math.max(.04,1-(u*2-1)**2));
      return { p:[x,y,(frontSide ? 1 : -1)*half*round], uv:[sampleX,v*(photo.image.height-1)] };
    };
    function face(a,b,c,photo,n) {
      faces.push({ a:a.p,b:b.p,c:c.p, texture:photo.image, uv:[a.uv,b.uv,c.uv], n });
    }
    for (const [photo,frontSide,edge] of [[front,true,frontEdge],[back,false,backEdge]]) {
      const grid = Array.from({ length: rows+1 },(_,row) =>
        Array.from({ length: columns+1 },(_,i) => point(photo,row/rows,i/columns,frontSide)));
      for (let row=0;row<=rows;row++) {
        edge.push(frontSide ? [grid[row][0],grid[row][columns]] : [grid[row][columns],grid[row][0]]);
        if (frontSide) measurements.push({ y:grid[row][0].p[1],
          w:Math.max(.22,(grid[row][columns].p[0]-grid[row][0].p[0])/2),
          d:Math.max(.12,grid[row][columns/2].p[2]) });
      }
      for (let row=0;row<rows;row++) for (let column=0;column<columns;column++) {
        const a=grid[row][column],b=grid[row][column+1],c=grid[row+1][column],e=grid[row+1][column+1];
        const normal=[0,0,frontSide ? 1 : -1];
        face(a,b,c,photo,normal); face(b,e,c,photo,normal);
      }
    }
    for (let i=0;i<2;i++) {
      for (let row=0;row<rows;row++) {
        const v=row/rows,next=(row+1)/rows;
        const [a,b]=span(side,v),[c,d2]=span(side,next);
        const py=v*(side.image.height-1), qy=next*(side.image.height-1);
        const first=i ? a : b, last=i ? b : a;
        const low=i ? c : d2, high=i ? d2 : c;
        const frontPoint={p:frontEdge[row][i].p,uv:[first,py]};
        const backPoint={p:backEdge[row][i].p,uv:[last,py]};
        const lowerFront={p:frontEdge[row+1][i].p,uv:[low,qy]};
        const lowerBack={p:backEdge[row+1][i].p,uv:[high,qy]};
        const n=[i ? 1 : -1,0,0];
        face(frontPoint,backPoint,lowerFront,side,n);
        face(backPoint,lowerBack,lowerFront,side,n);
      }
    }
    const sizeAt = y => measurements[clamp(Math.round((1-y/height)*rows),0,rows)];
    return { faces,sizeAt };
  }

  // Map the three pixel coordinates to a projected triangle without changing the original photo.
  function paintTexture(ctx,face,points) {
    const [[u0,v0],[u1,v1],[u2,v2]]=face.uv;
    const [[x0,y0],[x1,y1],[x2,y2]]=points;
    const du1=u1-u0,dv1=v1-v0,du2=u2-u0,dv2=v2-v0;
    const denominator=du1*dv2-du2*dv1;
    if (Math.abs(denominator)<.0001) return;
    const a=((x1-x0)*dv2-(x2-x0)*dv1)/denominator;
    const c=(du1*(x2-x0)-du2*(x1-x0))/denominator;
    const b=((y1-y0)*dv2-(y2-y0)*dv1)/denominator;
    const d=(du1*(y2-y0)-du2*(y1-y0))/denominator;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.lineTo(x2,y2); ctx.closePath();
    ctx.clip();
    ctx.transform(a,b,c,d,x0-a*u0-c*v0,y0-b*u0-d*v0);
    ctx.drawImage(face.texture,0,0);
    ctx.restore();
  }

  async function roomRelief(url) {
    let photo = await cutout({url});
    if (!photo) {
      const source = new Image();
      source.src = url;
      await source.decode();
      const factor = Math.min(1,420/source.naturalHeight);
      const image = canvasFor(Math.round(source.naturalWidth*factor),Math.round(source.naturalHeight*factor));
      image.getContext('2d').drawImage(source,0,0,image.width,image.height);
      photo = { image, rows:Array.from({length:image.height},() => [0,image.width-1]) };
    }
    const faces = [];
    const height = 1.66;
    const width = clamp(photo.image.width/photo.image.height*height,.45,2.14);
    const depth = clamp(width*.16,.09,.26);
    const sample = photo.image.getContext('2d').getImageData(Math.floor(photo.image.width/2),Math.floor(photo.image.height/2),1,1).data;
    const color = sample[3] < 95 ? [168,137,104] : Array.from(sample.slice(0,3),value => value*.8+24);
    function points(v) {
      const [left,right] = span(photo,v);
      const a = (left/photo.image.width-.5)*width;
      const b = (right/photo.image.width-.5)*width;
      const y = (1-v)*height;
      const row = v*(photo.image.height-1);
      return { front:[[a,y,depth/2],[b,y,depth/2]], back:[[a,y,-depth/2],[b,y,-depth/2]],
        uv:[[left,row],[right,row]] };
    }
    function solid(a,b,c,n) { faces.push({a,b,c,n,color,material:'linen'}); }
    function texture(a,b,c,uv) { faces.push({a,b,c,n:[0,0,1],texture:photo.image,uv}); }
    for (let i=0;i<25;i++) {
      const a=points(i/25),b=points((i+1)/25);
      texture(a.front[0],a.front[1],b.front[0],[a.uv[0],a.uv[1],b.uv[0]]);
      texture(a.front[1],b.front[1],b.front[0],[a.uv[1],b.uv[1],b.uv[0]]);
      solid(a.back[0],a.back[1],b.back[0],[0,0,-1]);
      solid(a.back[1],b.back[1],b.back[0],[0,0,-1]);
      for (const side of [0,1]) {
        const normal = [side ? 1 : -1,0,0];
        solid(a.front[side],a.back[side],b.front[side],normal);
        solid(a.back[side],b.back[side],b.front[side],normal);
      }
    }
    return { faces,view:{width:Math.max(1.22,width*1.34),height:1.95} };
  }

  window.photoMesh = { prepare,outline,paintTexture,roomRelief,cutoutObject: url => cutout({url}) };
})();

