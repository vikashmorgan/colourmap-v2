/**
 * The pirates' leathers (docs/specs/drive-pirates.md): crocodile with its big shining squares, lizard
 * in small lapping scales that turn colour with the light, and old worn hide. Asked 2026-12-26:
 * "lizard jackets, lizard fabric, or like crocodile kind of fabric". Drawn, never a picture; the uv of
 * what it covers is in metres, so a scale is the same size on a sleeve as on a back.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';
import { C, type Paint } from './paint';

export type Leather = 'croc' | 'lizard' | 'worn';

/** `a` and `b` are its dark and light, `groove` what lies between the scales. */
export function hide(kind: Leather, p: Paint, a: string, b: string, groove: string) {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.4,
    metalness: 0.05,
    envMap: p.env,
    side: THREE.DoubleSide,
    clearcoat: kind === 'croc' ? 0.9 : kind === 'lizard' ? 0.35 : 0.12,
    clearcoatRoughness: kind === 'croc' ? 0.16 : 0.4,
    envMapIntensity: 1.2,
    ...(kind === 'lizard'
      ? {
          iridescence: 0.7,
          iridescenceIOR: 1.5,
          iridescenceThicknessRange: [180, 380] as [number, number],
        }
      : {}),
  });
  m.defines = { USE_UV: '', ...(m.defines ?? {}) };
  m.onBeforeCompile = (s) => {
    s.uniforms.hA = { value: C(a) };
    s.uniforms.hB = { value: C(b) };
    s.uniforms.hG = { value: C(groove) };
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      uniform vec3 hA, hB, hG; float hH; float hR; ${NOISE}
      float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      // Squarish scales: distance to the nearest edge between jittered cells, and the cell's own number.
      vec3 croc(vec2 p){ vec2 n=floor(p), f=p-n; vec2 mg, mr; float md=8.; vec2 id;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); vec2 c=n+g; vec2 o=vec2(.5+.62*(h1(c)-.5)+.0, .5+.66*(h1(c+7.3)-.5)); vec2 r=g+o-f; r.x+=0.; float d=pow(pow(abs(r.x),2.3)+pow(abs(r.y),2.3),1./2.3); if(d<md){md=d;mr=r;mg=g;id=c;} }
        float e=8.; for(int j=-REACH;j<=REACH;j++)for(int i=-REACH;i<=REACH;i++){ vec2 g=mg+vec2(i,j); vec2 c=n+g; vec2 o=vec2(.5+.62*(h1(c)-.5), .5+.66*(h1(c+7.3)-.5)); vec2 r=g+o-f; float d=pow(pow(abs(r.x),2.3)+pow(abs(r.y),2.3),1./2.3); if(dot(mr-r,mr-r)>1e-5) e=min(e,(d-md)*.6);} return vec3(e,h1(id+3.1),length(mr)); }
      vec3 scale(vec2 p){ // overlapping rows, each scale a rounded point
        vec3 best=vec3(0.); for(int k=1;k>=-1;k--){ float row=floor(p.y)+float(k); float x=p.x+.5*mod(row,2.); float c=floor(x); vec2 q=vec2(x-c-.5, p.y-row); // q.y 0..2 down from the root
          float w=.5*sqrt(max(0.,1.-pow(max(0.,(1.-q.y))/1.45,2.)))*smoothstep(-.55,-.1,q.y); float d=w-abs(q.x); if(d>0.&&q.y>-.5){ best=vec3(d, h1(vec2(c,row)), .5+q.y*.5); break; } } return best; }
      vec3 leather(vec2 uv, out float hgt){
        vec2 q; vec3 c; float px;
        #ifdef CROC
          float big=.5+.5*cNoise(vec3(uv*5.,2.)); q=uv/vec2(.034,.029); c=croc(q); px=max(fwidth(q.x),fwidth(q.y));
          float e=smoothstep(0.02,.02+max(.10,px*1.5),c.x); float dome=smoothstep(.0,.42,c.x);
          float grain=cFbm(vec3(uv*vec2(260.,190.),1.)); hgt=(e*.55+dome*.7)*.0034+grain*.00022*(1.-smoothstep(.2,.8,px*4.));
          vec3 k=mix(hA,hB,.65*c.y*big+.35*dome*(1.-c.y)); hR=mix(.75,.26+.12*c.y,e); return mix(hG,k*(.75+.4*dome),e);
        #elif defined(LIZARD)
          q=uv/vec2(.0125,.0105); c=scale(q); px=max(fwidth(q.x),fwidth(q.y));
          float e=smoothstep(0.,.14+px,c.x); float up=c.z; hgt=(e*.5+smoothstep(0.,.4,c.x)*.7+(1.-up)*.7)*.0016;
          float band=cFbm(vec3(uv*vec2(7.,11.),4.)); float spots=.16+.22*c.y+.55*smoothstep(.72,.97,sin(uv.y*52.+band*5.))*smoothstep(.2,.6,c.y+.25)+.25*smoothstep(.0,.9,up);
          vec3 k=mix(hA,hB,spots)*(.72+.5*c.y); hR=mix(.7,.34,e); return mix(hG,k,mix(1.,e,1.-smoothstep(.35,1.2,px)*.6));
        #else
          // Old cloth-soft leather: fine creases, rubbed pale where it folds, sand in the grain.
          q=uv; px=max(fwidth(q.x),fwidth(q.y)); c=vec3(0.);
          float fold=cFbm(vec3(uv*vec2(16.,9.),3.)); float crease=1.-abs(2.*cNoise(vec3(uv*vec2(58.,34.)+fold*3.,6.))-1.);
          float pores=cFbm(vec3(uv*vec2(420.,400.),2.)); float rub=smoothstep(.45,.72,fold); float line=smoothstep(.86,1.,crease);
          hgt=fold*.0022-line*.0007+pores*.00025*(1.-smoothstep(.001,.004,px)); hR=mix(.52,.8,rub);
          return mix(mix(hA,hB,rub*.75+.2*pores),hG,line*.55);
        #endif
      }
      vec3 bumpBy(vec3 n, vec3 pos, float h){ vec3 sx=dFdx(pos), sy=dFdy(pos); vec3 r1=cross(sy,n), r2=cross(n,sx); float det=dot(sx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-g); }`,
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb*=leather(vUv,hH);',
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=hR;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal=bumpBy(normal,-vViewPosition,-hH*-1.);',
      )
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal=normalize(mix(clearcoatNormal,normal,.8));',
      );
  };
  m.defines[kind.toUpperCase()] = '';
  // A phone looks only at the scales next to this one.
  m.defines.REACH = p.fine ? 2 : 1;
  m.customProgramCacheKey = () => `hide-${kind}-${p.fine}`;
  return m;
}
