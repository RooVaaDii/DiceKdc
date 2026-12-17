(()=>{var Kcel=s=>{s.fragmentShader=s.fragmentShader.replace("#include <opaque_fragment>","{float kd=max(dot(diffuseColor.rgb,vec3(.299,.587,.114)),.02);float kr=dot(outgoingLight,vec3(.299,.587,.114))/kd;float kb=kr>.78?1.:(kr>.4?.78:.62);outgoingLight=diffuseColor.rgb*kb+totalEmissiveRadiance;}\n#include <opaque_fragment>")};var vu=0,Sc=1,Mu=2;var bs=1,bu=2,ar=3,as=0,ln=1,mi=2,Ss=0,lr=1,wc=2,Ec=3,Ac=4,Su=5;var ws=100,wu=101,Eu=102,Au=103,Tu=104,Cu=200,Ru=201,Iu=202,Pu=203,Tc=204,Cc=205,Fu=206,Lu=207,Du=208,Nu=209,Bu=210,Uu=211,Ou=212,zu=213,ku=214,Qo=0,ta=1,ea=2,js=3,na=4,ia=5,sa=6,ra=7,Rc=0,Vu=1,Gu=2,gi=0,Ic=1,Pc=2,Fc=3,Qr=4,Lc=5,Dc=6,Nc=7;var Bc=300,Es=301,cr=302,Pa=303,Fa=304,oa=1e3,ui=1001,aa=1002,an=1003,Hu=1004;var to=1005;var bn=1006,La=1007;var Ui=1008;var In=1009,Uc=1010,Oc=1011,hr=1012,Da=1013,ni=1014,ii=1015,si=1016,Na=1017,Ba=1018,As=1020,zc=35902,kc=35899,Vc=1021,Gc=1022,ri=1023,Pi=1026,Oi=1027,Hc=1028,Ua=1029,ls=1030,Oa=1031;var za=1033,eo=33776,no=33777,io=33778,so=33779,ka=35840,Va=35841,Ga=35842,Ha=35843,Wa=36196,qa=37492,Xa=37496,Ya=37488,$a=37489,ro=37490,Ja=37491,Za=37808,ja=37809,Ka=37810,Qa=37811,tl=37812,el=37813,nl=37814,il=37815,sl=37816,rl=37817,ol=37818,al=37819,ll=37820,cl=37821,hl=36492,ul=36494,dl=36495,fl=36283,pl=36284,oo=36285,ml=36286;var Lr=2300,la=2301,jo=2302,mc=2303,gc=2400,xc=2401,yc=2402;var Wu=3200;var gl=0,qu=1,zi="",Qe="srgb",Dr="srgb-linear",Nr="linear",we="srgb";var Ko=7680;var Xu=519,Yu=512,$u=513,Ju=514,Wc=515,Zu=516,ju=517,qc=518,Xc=519,Ku=35044;var Yc="300 es",Hn=2e3,Ks=2001;function Yf(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function $f(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function Br(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function Qu(){let s=Br("canvas");return s.style.display="block",s}var Jh={},Qs=null;function $c(...s){let t="THREE."+s.shift();Qs?Qs("log",t,...s):console.log(t,...s)}function td(s){let t=s[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=s[1];e&&e.isStackTrace?s[0]+=" "+e.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function Qt(...s){s=td(s);let t="THREE."+s.shift();if(Qs)Qs("warn",t,...s);else{let e=s[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...s)}}function ee(...s){s=td(s);let t="THREE."+s.shift();if(Qs)Qs("error",t,...s);else{let e=s[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...s)}}function Fr(...s){let t=s.join(" ");t in Jh||(Jh[t]=!0,Qt(...s))}function ed(s,t,e){return new Promise(function(n,i){function r(){switch(s.clientWaitSync(t,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:i();break;case s.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}var nd={[Qo]:Qo,[ea]:sa,[na]:na,[js]:ia,[ta]:ta,[sa]:ea,[ra]:ra,[ia]:js},fi=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let r=0,o=i.length;r<o;r++)i[r].call(this,t);t.target=null}}},pn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Yl=Math.PI/180,ca=180/Math.PI;function ao(){let s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(pn[s&255]+pn[s>>8&255]+pn[s>>16&255]+pn[s>>24&255]+"-"+pn[t&255]+pn[t>>8&255]+"-"+pn[t>>16&15|64]+pn[t>>24&255]+"-"+pn[e&63|128]+pn[e>>8&255]+"-"+pn[e>>16&255]+pn[e>>24&255]+pn[n&255]+pn[n>>8&255]+pn[n>>16&255]+pn[n>>24&255]).toLowerCase()}function ye(s,t,e){return Math.max(t,Math.min(e,s))}function Jf(s,t){return(s%t+t)%t}function $l(s,t,e){return(1-e)*s+e*t}function id(s){return Math.pow(2,Math.floor(Math.log(s)/Math.LN2))}function Jc(s){switch(s.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Zf(s,t){if(t.constructor===Float32Array)return s;let e=Jc(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(s/e,-1)}function jf(s,t){if(t.constructor===Float32Array)return s;let e=Jc(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(s*e)}var th=class th{constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=ye(this.x,t.x,e.x),this.y=ye(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=ye(this.x,t,e),this.y=ye(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ye(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(ye(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*n-o*i+t.x,this.y=r*i+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};th.prototype.isVector2=!0;var he=th,Ne=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,o,a){let c=n[i+0],l=n[i+1],h=n[i+2],d=n[i+3],u=r[o+0],f=r[o+1],g=r[o+2],_=r[o+3];if(d!==_||c!==u||l!==f||h!==g){let p=c*u+l*f+h*g+d*_;p<0&&(u=-u,f=-f,g=-g,_=-_,p=-p);let m=1-a;if(p<.9995){let x=Math.acos(p),w=Math.sin(x);m=Math.sin(m*x)/w,a=Math.sin(a*x)/w,c=c*m+u*a,l=l*m+f*a,h=h*m+g*a,d=d*m+_*a}else{c=c*m+u*a,l=l*m+f*a,h=h*m+g*a,d=d*m+_*a;let x=1/Math.sqrt(c*c+l*l+h*h+d*d);c*=x,l*=x,h*=x,d*=x}}t[e]=c,t[e+1]=l,t[e+2]=h,t[e+3]=d}static multiplyQuaternionsFlat(t,e,n,i,r,o){let a=n[i],c=n[i+1],l=n[i+2],h=n[i+3],d=r[o],u=r[o+1],f=r[o+2],g=r[o+3];return t[e]=a*g+h*d+c*f-l*u,t[e+1]=c*g+h*u+l*d-a*f,t[e+2]=l*g+h*f+a*u-c*d,t[e+3]=h*g-a*d-c*u-l*f,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,r=t._z,o=t._order,a=Math.cos,c=Math.sin,l=a(n/2),h=a(i/2),d=a(r/2),u=c(n/2),f=c(i/2),g=c(r/2);switch(o){case"XYZ":this._x=u*h*d+l*f*g,this._y=l*f*d-u*h*g,this._z=l*h*g+u*f*d,this._w=l*h*d-u*f*g;break;case"YXZ":this._x=u*h*d+l*f*g,this._y=l*f*d-u*h*g,this._z=l*h*g-u*f*d,this._w=l*h*d+u*f*g;break;case"ZXY":this._x=u*h*d-l*f*g,this._y=l*f*d+u*h*g,this._z=l*h*g+u*f*d,this._w=l*h*d-u*f*g;break;case"ZYX":this._x=u*h*d-l*f*g,this._y=l*f*d+u*h*g,this._z=l*h*g-u*f*d,this._w=l*h*d+u*f*g;break;case"YZX":this._x=u*h*d+l*f*g,this._y=l*f*d+u*h*g,this._z=l*h*g-u*f*d,this._w=l*h*d-u*f*g;break;case"XZY":this._x=u*h*d-l*f*g,this._y=l*f*d-u*h*g,this._z=l*h*g+u*f*d,this._w=l*h*d+u*f*g;break;default:Qt("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],r=e[8],o=e[1],a=e[5],c=e[9],l=e[2],h=e[6],d=e[10],u=n+a+d;if(u>0){let f=.5/Math.sqrt(u+1);this._w=.25/f,this._x=(h-c)*f,this._y=(r-l)*f,this._z=(o-i)*f}else if(n>a&&n>d){let f=2*Math.sqrt(1+n-a-d);this._w=(h-c)/f,this._x=.25*f,this._y=(i+o)/f,this._z=(r+l)/f}else if(a>d){let f=2*Math.sqrt(1+a-n-d);this._w=(r-l)/f,this._x=(i+o)/f,this._y=.25*f,this._z=(c+h)/f}else{let f=2*Math.sqrt(1+d-n-a);this._w=(o-i)/f,this._x=(r+l)/f,this._y=(c+h)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(ye(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,r=t._z,o=t._w,a=e._x,c=e._y,l=e._z,h=e._w;return this._x=n*h+o*a+i*l-r*c,this._y=i*h+o*c+r*a-n*l,this._z=r*h+o*l+n*c-i*a,this._w=o*h-n*a-i*c-r*l,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,r=t._z,o=t._w,a=this.dot(t);a<0&&(n=-n,i=-i,r=-r,o=-o,a=-a);let c=1-e;if(a<.9995){let l=Math.acos(a),h=Math.sin(l);c=Math.sin(c*l)/h,e=Math.sin(e*l)/h,this._x=this._x*c+n*e,this._y=this._y*c+i*e,this._z=this._z*c+r*e,this._w=this._w*c+o*e,this._onChangeCallback()}else this._x=this._x*c+n*e,this._y=this._y*c+i*e,this._z=this._z*c+r*e,this._w=this._w*c+o*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},eh=class eh{constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Zh.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Zh.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=t.elements,o=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*o,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*o,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*o,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,r=t.x,o=t.y,a=t.z,c=t.w,l=2*(o*i-a*n),h=2*(a*e-r*i),d=2*(r*n-o*e);return this.x=e+c*l+o*d-a*h,this.y=n+c*h+a*l-r*d,this.z=i+c*d+r*h-o*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=ye(this.x,t.x,e.x),this.y=ye(this.y,t.y,e.y),this.z=ye(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=ye(this.x,t,e),this.y=ye(this.y,t,e),this.z=ye(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ye(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,r=t.z,o=e.x,a=e.y,c=e.z;return this.x=i*c-r*a,this.y=r*o-n*c,this.z=n*a-i*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Jl.copy(this).projectOnVector(t),this.sub(Jl)}reflect(t){return this.sub(Jl.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(ye(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};eh.prototype.isVector3=!0;var X=eh,Jl=new X,Zh=new Ne,nh=class nh{constructor(t,e,n,i,r,o,a,c,l){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,o,a,c,l)}set(t,e,n,i,r,o,a,c,l){let h=this.elements;return h[0]=t,h[1]=i,h[2]=a,h[3]=e,h[4]=r,h[5]=c,h[6]=n,h[7]=o,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,o=n[0],a=n[3],c=n[6],l=n[1],h=n[4],d=n[7],u=n[2],f=n[5],g=n[8],_=i[0],p=i[3],m=i[6],x=i[1],w=i[4],v=i[7],b=i[2],M=i[5],y=i[8];return r[0]=o*_+a*x+c*b,r[3]=o*p+a*w+c*M,r[6]=o*m+a*v+c*y,r[1]=l*_+h*x+d*b,r[4]=l*p+h*w+d*M,r[7]=l*m+h*v+d*y,r[2]=u*_+f*x+g*b,r[5]=u*p+f*w+g*M,r[8]=u*m+f*v+g*y,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8];return e*o*h-e*a*l-n*r*h+n*a*c+i*r*l-i*o*c}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8],d=h*o-a*l,u=a*c-h*r,f=l*r-o*c,g=e*d+n*u+i*f;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let _=1/g;return t[0]=d*_,t[1]=(i*l-h*n)*_,t[2]=(a*n-i*o)*_,t[3]=u*_,t[4]=(h*e-i*c)*_,t[5]=(i*r-a*e)*_,t[6]=f*_,t[7]=(n*c-l*e)*_,t[8]=(o*e-n*r)*_,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,o,a){let c=Math.cos(r),l=Math.sin(r);return this.set(n*c,n*l,-n*(c*o+l*a)+o+t,-i*l,i*c,-i*(-l*o+c*a)+a+e,0,0,1),this}scale(t,e){return Fr("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Zl.makeScale(t,e)),this}rotate(t){return Fr("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Zl.makeRotation(-t)),this}translate(t,e){return Fr("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Zl.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}};nh.prototype.isMatrix3=!0;var se=nh,Zl=new se,jh=new se().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Kh=new se().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Kf(){let s={enabled:!0,workingColorSpace:Dr,spaces:{},convert:function(i,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===we&&(i.r=Ii(i.r),i.g=Ii(i.g),i.b=Ii(i.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===we&&(i.r=Zs(i.r),i.g=Zs(i.g),i.b=Zs(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===zi?Nr:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,o){return i.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[Dr]:{primaries:t,whitePoint:n,transfer:Nr,toXYZ:jh,fromXYZ:Kh,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Qe},outputColorSpaceConfig:{drawingBufferColorSpace:Qe}},[Qe]:{primaries:t,whitePoint:n,transfer:we,toXYZ:jh,fromXYZ:Kh,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Qe}}}),s}var pe=Kf();function Ii(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Zs(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}var Us,ha=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Us===void 0&&(Us=Br("canvas")),Us.width=t.width,Us.height=t.height;let i=Us.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Us}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Br("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let o=0;o<r.length;o++)r[o]=Ii(r[o]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Ii(e[n]/255)*255):e[n]=Ii(e[n]);return{data:e,width:t.width,height:t.height}}else return Qt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Qf=0,tr=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Qf++}),this.uuid=ao(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let o=0,a=i.length;o<a;o++)i[o].isDataTexture?r.push(jl(i[o].image)):r.push(jl(i[o]))}else r=jl(i);n.url=r}return e||(t.images[this.uuid]=n),n}};function jl(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?ha.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(Qt("Texture: Unable to serialize Texture."),{})}var tp=0,Kl=new X,Sn=class s extends fi{constructor(t=s.DEFAULT_IMAGE,e=s.DEFAULT_MAPPING,n=ui,i=ui,r=bn,o=Ui,a=ri,c=In,l=s.DEFAULT_ANISOTROPY,h=zi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:tp++}),this.uuid=ao(),this.name="",this.source=new tr(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=o,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new he(0,0),this.repeat=new he(1,1),this.center=new he(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new se,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Kl).x}get height(){return this.source.getSize(Kl).y}get depth(){return this.source.getSize(Kl).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){Qt(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){Qt(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Bc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case oa:t.x=t.x-Math.floor(t.x);break;case ui:t.x=t.x<0?0:1;break;case aa:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case oa:t.y=t.y-Math.floor(t.y);break;case ui:t.y=t.y<0?0:1;break;case aa:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Sn.DEFAULT_IMAGE=null;Sn.DEFAULT_MAPPING=Bc;Sn.DEFAULT_ANISOTROPY=1;var ih=class ih{constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*i+o[12]*r,this.y=o[1]*e+o[5]*n+o[9]*i+o[13]*r,this.z=o[2]*e+o[6]*n+o[10]*i+o[14]*r,this.w=o[3]*e+o[7]*n+o[11]*i+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r,c=t.elements,l=c[0],h=c[4],d=c[8],u=c[1],f=c[5],g=c[9],_=c[2],p=c[6],m=c[10];if(Math.abs(h-u)<.01&&Math.abs(d-_)<.01&&Math.abs(g-p)<.01){if(Math.abs(h+u)<.1&&Math.abs(d+_)<.1&&Math.abs(g+p)<.1&&Math.abs(l+f+m-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let w=(l+1)/2,v=(f+1)/2,b=(m+1)/2,M=(h+u)/4,y=(d+_)/4,A=(g+p)/4;return w>v&&w>b?w<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(w),i=M/n,r=y/n):v>b?v<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(v),n=M/i,r=A/i):b<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(b),n=y/r,i=A/r),this.set(n,i,r,e),this}let x=Math.sqrt((p-g)*(p-g)+(d-_)*(d-_)+(u-h)*(u-h));return Math.abs(x)<.001&&(x=1),this.x=(p-g)/x,this.y=(d-_)/x,this.z=(u-h)/x,this.w=Math.acos((l+f+m-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=ye(this.x,t.x,e.x),this.y=ye(this.y,t.y,e.y),this.z=ye(this.z,t.z,e.z),this.w=ye(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=ye(this.x,t,e),this.y=ye(this.y,t,e),this.z=ye(this.z,t,e),this.w=ye(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ye(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};ih.prototype.isVector4=!0;var Ue=ih,ua=class extends fi{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:bn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new Ue(0,0,t,e),this.scissorTest=!1,this.viewport=new Ue(0,0,t,e),this.textures=[];let i=n.count;for(let r=0;r<i;r++)this.textures[r]=new Sn({width:t,height:e,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(t={}){let e={minFilter:bn,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.mipmapsAutoUpdate!==void 0&&(e.mipmapsAutoUpdate=t.mipmapsAutoUpdate),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),t!==null&&t.renderTarget===null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let i=0,r=this.textures.length;i<r;i++)this.textures[i].image.width=t,this.textures[i].image.height=e,this.textures[i].image.depth=n,this.textures[i].isData3DTexture!==!0&&(this.textures[i].isArrayTexture=this.textures[i].image.depth>1);this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let i=Object.assign({},t.textures[e].image);this.textures[e].source=new tr(i)}if(this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveColorBuffer=t.resolveColorBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,this.storeMultisampledColorBuffer=t.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=t.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=t.storeMultisampledStencilBuffer,t.depthTexture!==null)if(t.depthTexture.renderTarget===t){let e=t.depthTexture.clone();e.renderTarget=null,this.depthTexture=e}else this.depthTexture=t.depthTexture;else this.depthTexture=null;return this.samples=t.samples,this.multiview=t.multiview,this.useArrayDepthTexture=t.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},Bn=class extends ua{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},Ur=class extends Sn{constructor(t=null,e=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=an,this.minFilter=an,this.wrapR=ui,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var da=class extends Sn{constructor(t=null,e=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=an,this.minFilter=an,this.wrapR=ui,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}};var Ia=class Ia{constructor(t,e,n,i,r,o,a,c,l,h,d,u,f,g,_,p){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,o,a,c,l,h,d,u,f,g,_,p)}set(t,e,n,i,r,o,a,c,l,h,d,u,f,g,_,p){let m=this.elements;return m[0]=t,m[4]=e,m[8]=n,m[12]=i,m[1]=r,m[5]=o,m[9]=a,m[13]=c,m[2]=l,m[6]=h,m[10]=d,m[14]=u,m[3]=f,m[7]=g,m[11]=_,m[15]=p,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new Ia().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/Os.setFromMatrixColumn(t,0).length(),r=1/Os.setFromMatrixColumn(t,1).length(),o=1/Os.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,r=t.z,o=Math.cos(n),a=Math.sin(n),c=Math.cos(i),l=Math.sin(i),h=Math.cos(r),d=Math.sin(r);if(t.order==="XYZ"){let u=o*h,f=o*d,g=a*h,_=a*d;e[0]=c*h,e[4]=-c*d,e[8]=l,e[1]=f+g*l,e[5]=u-_*l,e[9]=-a*c,e[2]=_-u*l,e[6]=g+f*l,e[10]=o*c}else if(t.order==="YXZ"){let u=c*h,f=c*d,g=l*h,_=l*d;e[0]=u+_*a,e[4]=g*a-f,e[8]=o*l,e[1]=o*d,e[5]=o*h,e[9]=-a,e[2]=f*a-g,e[6]=_+u*a,e[10]=o*c}else if(t.order==="ZXY"){let u=c*h,f=c*d,g=l*h,_=l*d;e[0]=u-_*a,e[4]=-o*d,e[8]=g+f*a,e[1]=f+g*a,e[5]=o*h,e[9]=_-u*a,e[2]=-o*l,e[6]=a,e[10]=o*c}else if(t.order==="ZYX"){let u=o*h,f=o*d,g=a*h,_=a*d;e[0]=c*h,e[4]=g*l-f,e[8]=u*l+_,e[1]=c*d,e[5]=_*l+u,e[9]=f*l-g,e[2]=-l,e[6]=a*c,e[10]=o*c}else if(t.order==="YZX"){let u=o*c,f=o*l,g=a*c,_=a*l;e[0]=c*h,e[4]=_-u*d,e[8]=g*d+f,e[1]=d,e[5]=o*h,e[9]=-a*h,e[2]=-l*h,e[6]=f*d+g,e[10]=u-_*d}else if(t.order==="XZY"){let u=o*c,f=o*l,g=a*c,_=a*l;e[0]=c*h,e[4]=-d,e[8]=l*h,e[1]=u*d+_,e[5]=o*h,e[9]=f*d-g,e[2]=g*d-f,e[6]=a*h,e[10]=_*d+u}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(ep,t,np)}lookAt(t,e,n){let i=this.elements;return Dn.subVectors(t,e),Dn.lengthSq()===0&&(Dn.z=1),Dn.normalize(),Zi.crossVectors(n,Dn),Zi.lengthSq()===0&&(Math.abs(n.z)===1?Dn.x+=1e-4:Dn.z+=1e-4,Dn.normalize(),Zi.crossVectors(n,Dn)),Zi.normalize(),Po.crossVectors(Dn,Zi),i[0]=Zi.x,i[4]=Po.x,i[8]=Dn.x,i[1]=Zi.y,i[5]=Po.y,i[9]=Dn.y,i[2]=Zi.z,i[6]=Po.z,i[10]=Dn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,o=n[0],a=n[4],c=n[8],l=n[12],h=n[1],d=n[5],u=n[9],f=n[13],g=n[2],_=n[6],p=n[10],m=n[14],x=n[3],w=n[7],v=n[11],b=n[15],M=i[0],y=i[4],A=i[8],k=i[12],N=i[1],F=i[5],U=i[9],L=i[13],C=i[2],B=i[6],O=i[10],G=i[14],Y=i[3],W=i[7],Z=i[11],et=i[15];return r[0]=o*M+a*N+c*C+l*Y,r[4]=o*y+a*F+c*B+l*W,r[8]=o*A+a*U+c*O+l*Z,r[12]=o*k+a*L+c*G+l*et,r[1]=h*M+d*N+u*C+f*Y,r[5]=h*y+d*F+u*B+f*W,r[9]=h*A+d*U+u*O+f*Z,r[13]=h*k+d*L+u*G+f*et,r[2]=g*M+_*N+p*C+m*Y,r[6]=g*y+_*F+p*B+m*W,r[10]=g*A+_*U+p*O+m*Z,r[14]=g*k+_*L+p*G+m*et,r[3]=x*M+w*N+v*C+b*Y,r[7]=x*y+w*F+v*B+b*W,r[11]=x*A+w*U+v*O+b*Z,r[15]=x*k+w*L+v*G+b*et,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],o=t[1],a=t[5],c=t[9],l=t[13],h=t[2],d=t[6],u=t[10],f=t[14],g=t[3],_=t[7],p=t[11],m=t[15],x=c*f-l*u,w=a*f-l*d,v=a*u-c*d,b=o*f-l*h,M=o*u-c*h,y=o*d-a*h;return e*(_*x-p*w+m*v)-n*(g*x-p*b+m*M)+i*(g*w-_*b+m*y)-r*(g*v-_*M+p*y)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[1],o=t[5],a=t[9],c=t[2],l=t[6],h=t[10];return e*(o*h-a*l)-n*(r*h-a*c)+i*(r*l-o*c)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8],d=t[9],u=t[10],f=t[11],g=t[12],_=t[13],p=t[14],m=t[15],x=e*a-n*o,w=e*c-i*o,v=e*l-r*o,b=n*c-i*a,M=n*l-r*a,y=i*l-r*c,A=h*_-d*g,k=h*p-u*g,N=h*m-f*g,F=d*p-u*_,U=d*m-f*_,L=u*m-f*p,C=x*L-w*U+v*F+b*N-M*k+y*A;if(C===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let B=1/C;return t[0]=(a*L-c*U+l*F)*B,t[1]=(i*U-n*L-r*F)*B,t[2]=(_*y-p*M+m*b)*B,t[3]=(u*M-d*y-f*b)*B,t[4]=(c*N-o*L-l*k)*B,t[5]=(e*L-i*N+r*k)*B,t[6]=(p*v-g*y-m*w)*B,t[7]=(h*y-u*v+f*w)*B,t[8]=(o*U-a*N+l*A)*B,t[9]=(n*N-e*U-r*A)*B,t[10]=(g*M-_*v+m*x)*B,t[11]=(d*v-h*M-f*x)*B,t[12]=(a*k-o*F-c*A)*B,t[13]=(e*F-n*k+i*A)*B,t[14]=(_*w-g*b-p*x)*B,t[15]=(h*b-d*w+u*x)*B,this}scale(t){let e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),r=1-n,o=t.x,a=t.y,c=t.z,l=r*o,h=r*a;return this.set(l*o+n,l*a-i*c,l*c+i*a,0,l*a+i*c,h*a+n,h*c-i*o,0,l*c-i*a,h*c+i*o,r*c*c+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,o){return this.set(1,n,r,0,t,1,o,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,r=e._x,o=e._y,a=e._z,c=e._w,l=r+r,h=o+o,d=a+a,u=r*l,f=r*h,g=r*d,_=o*h,p=o*d,m=a*d,x=c*l,w=c*h,v=c*d,b=n.x,M=n.y,y=n.z;return i[0]=(1-(_+m))*b,i[1]=(f+v)*b,i[2]=(g-w)*b,i[3]=0,i[4]=(f-v)*M,i[5]=(1-(u+m))*M,i[6]=(p+x)*M,i[7]=0,i[8]=(g+w)*y,i[9]=(p-x)*y,i[10]=(1-(u+_))*y,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let o=Os.set(i[0],i[1],i[2]).length(),a=Os.set(i[4],i[5],i[6]).length(),c=Os.set(i[8],i[9],i[10]).length();r<0&&(o=-o),jn.copy(this);let l=1/o,h=1/a,d=1/c;return jn.elements[0]*=l,jn.elements[1]*=l,jn.elements[2]*=l,jn.elements[4]*=h,jn.elements[5]*=h,jn.elements[6]*=h,jn.elements[8]*=d,jn.elements[9]*=d,jn.elements[10]*=d,e.setFromRotationMatrix(jn),n.x=o,n.y=a,n.z=c,this}makePerspective(t,e,n,i,r,o,a=Hn,c=!1){let l=this.elements,h=2*r/(e-t),d=2*r/(n-i),u=(e+t)/(e-t),f=(n+i)/(n-i),g,_;if(c)g=r/(o-r),_=o*r/(o-r);else if(a===Hn)g=-(o+r)/(o-r),_=-2*o*r/(o-r);else if(a===Ks)g=-o/(o-r),_=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return l[0]=h,l[4]=0,l[8]=u,l[12]=0,l[1]=0,l[5]=d,l[9]=f,l[13]=0,l[2]=0,l[6]=0,l[10]=g,l[14]=_,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,n,i,r,o,a=Hn,c=!1){let l=this.elements,h=2/(e-t),d=2/(n-i),u=-(e+t)/(e-t),f=-(n+i)/(n-i),g,_;if(c)g=1/(o-r),_=o/(o-r);else if(a===Hn)g=-2/(o-r),_=-(o+r)/(o-r);else if(a===Ks)g=-1/(o-r),_=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return l[0]=h,l[4]=0,l[8]=0,l[12]=u,l[1]=0,l[5]=d,l[9]=0,l[13]=f,l[2]=0,l[6]=0,l[10]=g,l[14]=_,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}};Ia.prototype.isMatrix4=!0;var Re=Ia,Os=new X,jn=new Re,ep=new X(0,0,0),np=new X(1,1,1),Zi=new X,Po=new X,Dn=new X,Qh=new Re,tu=new Ne,Fi=class s{constructor(t=0,e=0,n=0,i=s.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,r=i[0],o=i[4],a=i[8],c=i[1],l=i[5],h=i[9],d=i[2],u=i[6],f=i[10];switch(e){case"XYZ":this._y=Math.asin(ye(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,f),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(u,l),this._z=0);break;case"YXZ":this._x=Math.asin(-ye(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(ye(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-d,f),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-ye(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(u,f),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin(ye(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-ye(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(u,l),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,f),this._y=0);break;default:Qt("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Qh.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Qh,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return tu.setFromEuler(this),this.setFromQuaternion(tu,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Fi.DEFAULT_ORDER="XYZ";var er=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},ip=0,eu=new X,zs=new Ne,wi=new Re,Fo=new X,Cr=new X,sp=new X,rp=new Ne,nu=new X(1,0,0),iu=new X(0,1,0),su=new X(0,0,1),ru={type:"added"},op={type:"removed"},ks={type:"childadded",child:null},Ql={type:"childremoved",child:null},gn=class s extends fi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ip++}),this.uuid=ao(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=s.DEFAULT_UP.clone();let t=new X,e=new Fi,n=new Ne,i=new X(1,1,1);function r(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Re},normalMatrix:{value:new se}}),this.matrix=new Re,this.matrixWorld=new Re,this.matrixAutoUpdate=s.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=s.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new er,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return zs.setFromAxisAngle(t,e),this.quaternion.multiply(zs),this}rotateOnWorldAxis(t,e){return zs.setFromAxisAngle(t,e),this.quaternion.premultiply(zs),this}rotateX(t){return this.rotateOnAxis(nu,t)}rotateY(t){return this.rotateOnAxis(iu,t)}rotateZ(t){return this.rotateOnAxis(su,t)}translateOnAxis(t,e){return eu.copy(t).applyQuaternion(this.quaternion),this.position.add(eu.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(nu,t)}translateY(t){return this.translateOnAxis(iu,t)}translateZ(t){return this.translateOnAxis(su,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(wi.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Fo.copy(t):Fo.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),Cr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?wi.lookAt(Cr,Fo,this.up):wi.lookAt(Fo,Cr,this.up),this.quaternion.setFromRotationMatrix(wi),i&&(wi.extractRotation(i.matrixWorld),zs.setFromRotationMatrix(wi),this.quaternion.premultiply(zs.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(ee("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(ru),ks.child=t,this.dispatchEvent(ks),ks.child=null):ee("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(op),Ql.child=t,this.dispatchEvent(Ql),Ql.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),wi.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),wi.multiply(t.parent.matrixWorld)),t.applyMatrix4(wi),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(ru),ks.child=t,this.dispatchEvent(ks),ks.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Cr,t,sp),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Cr,rp,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*i,r[13]+=n-r[1]*e-r[5]*n-r[9]*i,r[14]+=i-r[2]*e-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let r=this.children;for(let o=0,a=r.length;o<a;o++)r[o].updateWorldMatrix(!1,!0,n)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(a=>({...a})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let c=a.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let d=c[l];r(t.shapes,d)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(r(t.materials,this.material[c]));i.material=a}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let a=0;a<this.children.length;a++)i.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let a=0;a<this.animations.length;a++){let c=this.animations[a];i.animations.push(r(t.animations,c))}}if(e){let a=o(t.geometries),c=o(t.materials),l=o(t.textures),h=o(t.images),d=o(t.shapes),u=o(t.skeletons),f=o(t.animations),g=o(t.nodes);a.length>0&&(n.geometries=a),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),h.length>0&&(n.images=h),d.length>0&&(n.shapes=d),u.length>0&&(n.skeletons=u),f.length>0&&(n.animations=f),g.length>0&&(n.nodes=g)}return n.object=i,n;function o(a){let c=[];for(let l in a){let h=a[l];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};gn.DEFAULT_UP=new X(0,1,0);gn.DEFAULT_MATRIX_AUTO_UPDATE=!0;gn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Ri=class extends gn{constructor(){super(),this.isGroup=!0,this.type="Group"}},ap={type:"move"},nr=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Ri,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Ri,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new X,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new X),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Ri,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new X,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new X,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let i=null,r=null,o=null,a=this._targetRay,c=this._grip,l=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(l&&t.hand){o=!0;for(let _ of t.hand.values()){let p=e.getJointPose(_,n),m=this._getHandJoint(l,_);p!==null&&(m.matrix.fromArray(p.transform.matrix),m.matrix.decompose(m.position,m.quaternion,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=p.radius),m.visible=p!==null}let h=l.joints["index-finger-tip"],d=l.joints["thumb-tip"],u=h.position.distanceTo(d.position),f=.02,g=.005;l.inputState.pinching&&u>f+g?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&u<=f-g&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.quaternion,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1,c.eventsEnabled&&c.dispatchEvent({type:"gripUpdated",data:t,target:this})));a!==null&&(i=e.getPose(t.targetRaySpace,n),i===null&&r!==null&&(i=r),i!==null&&(a.matrix.fromArray(i.transform.matrix),a.matrix.decompose(a.position,a.quaternion,a.scale),a.matrixWorldNeedsUpdate=!0,i.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(i.linearVelocity)):a.hasLinearVelocity=!1,i.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(i.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(ap)))}return a!==null&&(a.visible=i!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new Ri;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},sd={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ji={h:0,s:0,l:0},Lo={h:0,s:0,l:0};function tc(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}var Zt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Qe){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,pe.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=pe.workingColorSpace){return this.r=t,this.g=e,this.b=n,pe.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=pe.workingColorSpace){if(t=Jf(t,1),e=ye(e,0,1),n=ye(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,o=2*n-r;this.r=tc(o,r,t+1/3),this.g=tc(o,r,t),this.b=tc(o,r,t-1/3)}return pe.colorSpaceToWorking(this,i),this}setStyle(t,e=Qe){function n(r){r!==void 0&&parseFloat(r)<1&&Qt("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,o=i[1],a=i[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:Qt("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=i[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);Qt("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Qe){let n=sd[t.toLowerCase()];return n!==void 0?this.setHex(n,e):Qt("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Ii(t.r),this.g=Ii(t.g),this.b=Ii(t.b),this}copyLinearToSRGB(t){return this.r=Zs(t.r),this.g=Zs(t.g),this.b=Zs(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Qe){return pe.workingToColorSpace(mn.copy(this),t),Math.round(ye(mn.r*255,0,255))*65536+Math.round(ye(mn.g*255,0,255))*256+Math.round(ye(mn.b*255,0,255))}getHexString(t=Qe){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=pe.workingColorSpace){pe.workingToColorSpace(mn.copy(this),e);let n=mn.r,i=mn.g,r=mn.b,o=Math.max(n,i,r),a=Math.min(n,i,r),c,l,h=(a+o)/2;if(a===o)c=0,l=0;else{let d=o-a;switch(l=h<=.5?d/(o+a):d/(2-o-a),o){case n:c=(i-r)/d+(i<r?6:0);break;case i:c=(r-n)/d+2;break;case r:c=(n-i)/d+4;break}c/=6}return t.h=c,t.s=l,t.l=h,t}getRGB(t,e=pe.workingColorSpace){return pe.workingToColorSpace(mn.copy(this),e),t.r=mn.r,t.g=mn.g,t.b=mn.b,t}getStyle(t=Qe){pe.workingToColorSpace(mn.copy(this),t);let e=mn.r,n=mn.g,i=mn.b;return t!==Qe?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(ji),this.setHSL(ji.h+t,ji.s+e,ji.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(ji),t.getHSL(Lo);let n=$l(ji.h,Lo.h,e),i=$l(ji.s,Lo.s,e),r=$l(ji.l,Lo.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},mn=new Zt;Zt.NAMES=sd;var ir=class extends gn{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Fi,this.environmentIntensity=1,this.environmentRotation=new Fi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),this.background=t.background!==null?t.background.clone():null,this.environment=t.environment!==null?t.environment.clone():null,this.fog=t.fog!==null?t.fog.clone():null,this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),this.overrideMaterial=t.overrideMaterial!==null?t.overrideMaterial.clone():null,this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),e.object.backgroundBlurriness=this.backgroundBlurriness,e.object.backgroundIntensity=this.backgroundIntensity,e.object.backgroundRotation=this.backgroundRotation.toArray(),e.object.environmentIntensity=this.environmentIntensity,e.object.environmentRotation=this.environmentRotation.toArray(),e}},Kn=new X,Ei=new X,ec=new X,Ai=new X,Vs=new X,Gs=new X,ou=new X,nc=new X,ic=new X,sc=new X,rc=new Ue,oc=new Ue,ac=new Ue,es=class s{constructor(t=new X,e=new X,n=new X){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,i){i.subVectors(n,e),Kn.subVectors(t,e),i.cross(Kn);let r=i.lengthSq();return r>0?i.multiplyScalar(1/Math.sqrt(r)):i.set(0,0,0)}static getBarycoord(t,e,n,i,r){Kn.subVectors(i,e),Ei.subVectors(n,e),ec.subVectors(t,e);let o=Kn.dot(Kn),a=Kn.dot(Ei),c=Kn.dot(ec),l=Ei.dot(Ei),h=Ei.dot(ec),d=o*l-a*a;if(d===0)return r.set(0,0,0),null;let u=1/d,f=(l*c-a*h)*u,g=(o*h-a*c)*u;return r.set(1-f-g,g,f)}static containsPoint(t,e,n,i){return this.getBarycoord(t,e,n,i,Ai)===null?!1:Ai.x>=0&&Ai.y>=0&&Ai.x+Ai.y<=1}static getInterpolation(t,e,n,i,r,o,a,c){return this.getBarycoord(t,e,n,i,Ai)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,Ai.x),c.addScaledVector(o,Ai.y),c.addScaledVector(a,Ai.z),c)}static getInterpolatedAttribute(t,e,n,i,r,o){return rc.setScalar(0),oc.setScalar(0),ac.setScalar(0),rc.fromBufferAttribute(t,e),oc.fromBufferAttribute(t,n),ac.fromBufferAttribute(t,i),o.setScalar(0),o.addScaledVector(rc,r.x),o.addScaledVector(oc,r.y),o.addScaledVector(ac,r.z),o}static isFrontFacing(t,e,n,i){return Kn.subVectors(n,e),Ei.subVectors(t,e),Kn.cross(Ei).dot(i)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,i){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[i]),this}setFromAttributeAndIndices(t,e,n,i){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,i),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Kn.subVectors(this.c,this.b),Ei.subVectors(this.a,this.b),Kn.cross(Ei).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return s.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return s.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,i,r){return s.getInterpolation(t,this.a,this.b,this.c,e,n,i,r)}containsPoint(t){return s.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return s.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,i=this.b,r=this.c,o,a;Vs.subVectors(i,n),Gs.subVectors(r,n),nc.subVectors(t,n);let c=Vs.dot(nc),l=Gs.dot(nc);if(c<=0&&l<=0)return e.copy(n);ic.subVectors(t,i);let h=Vs.dot(ic),d=Gs.dot(ic);if(h>=0&&d<=h)return e.copy(i);let u=c*d-h*l;if(u<=0&&c>=0&&h<=0&&c-h>0)return o=c/(c-h),e.copy(n).addScaledVector(Vs,o);sc.subVectors(t,r);let f=Vs.dot(sc),g=Gs.dot(sc);if(g>=0&&f<=g)return e.copy(r);let _=f*l-c*g;if(_<=0&&l>=0&&g<=0)return a=l/(l-g),e.copy(n).addScaledVector(Gs,a);let p=h*g-f*d;if(p<=0&&d-h>=0&&f-g>=0)return ou.subVectors(r,i),a=(d-h)/(d-h+(f-g)),e.copy(i).addScaledVector(ou,a);let m=1/(p+_+u);return o=_*m,a=u*m,e.copy(n).addScaledVector(Vs,o).addScaledVector(Gs,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},ns=class{constructor(t=new X(1/0,1/0,1/0),e=new X(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Qn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Qn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Qn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,Qn):Qn.fromBufferAttribute(r,o),Qn.applyMatrix4(t.matrixWorld),this.expandByPoint(Qn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Do.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Do.copy(n.boundingBox)),Do.applyMatrix4(t.matrixWorld),this.union(Do)}let i=t.children;for(let r=0,o=i.length;r<o;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Qn),Qn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Rr),No.subVectors(this.max,Rr),Hs.subVectors(t.a,Rr),Ws.subVectors(t.b,Rr),qs.subVectors(t.c,Rr),Ki.subVectors(Ws,Hs),Qi.subVectors(qs,Ws),ys.subVectors(Hs,qs);let e=[0,-Ki.z,Ki.y,0,-Qi.z,Qi.y,0,-ys.z,ys.y,Ki.z,0,-Ki.x,Qi.z,0,-Qi.x,ys.z,0,-ys.x,-Ki.y,Ki.x,0,-Qi.y,Qi.x,0,-ys.y,ys.x,0];return!lc(e,Hs,Ws,qs,No)||(e=[1,0,0,0,1,0,0,0,1],!lc(e,Hs,Ws,qs,No))?!1:(Bo.crossVectors(Ki,Qi),e=[Bo.x,Bo.y,Bo.z],lc(e,Hs,Ws,qs,No))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Qn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Qn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Ti[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Ti[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Ti[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Ti[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Ti[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Ti[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Ti[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Ti[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Ti),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},Ti=[new X,new X,new X,new X,new X,new X,new X,new X],Qn=new X,Do=new ns,Hs=new X,Ws=new X,qs=new X,Ki=new X,Qi=new X,ys=new X,Rr=new X,No=new X,Bo=new X,_s=new X;function lc(s,t,e,n,i){for(let r=0,o=s.length-3;r<=o;r+=3){_s.fromArray(s,r);let a=i.x*Math.abs(_s.x)+i.y*Math.abs(_s.y)+i.z*Math.abs(_s.z),c=t.dot(_s),l=e.dot(_s),h=n.dot(_s);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>a)return!1}return!0}var Je=new X,Uo=new he,lp=0,di=class extends fi{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:lp++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Ku,this.updateRanges=[],this.gpuType=ii,this.version=0,this._normalizationScale=t!==void 0?Jc(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Uo.fromBufferAttribute(this,e),Uo.applyMatrix3(t),this.setXY(e,Uo.x,Uo.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Je.fromBufferAttribute(this,e),Je.applyMatrix3(t),this.setXYZ(e,Je.x,Je.y,Je.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Je.fromBufferAttribute(this,e),Je.applyMatrix4(t),this.setXYZ(e,Je.x,Je.y,Je.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Je.fromBufferAttribute(this,e),Je.applyNormalMatrix(t),this.setXYZ(e,Je.x,Je.y,Je.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Je.fromBufferAttribute(this,e),Je.transformDirection(t),this.setXYZ(e,Je.x,Je.y,Je.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Zf(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):jf(t,this.array)}};var Or=class extends di{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var zr=class extends di{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var cn=class extends di{constructor(t,e,n){super(new Float32Array(t),e,n)}},cp=new ns,Ir=new X,cc=new X,sr=class{constructor(t=new X,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):cp.setFromPoints(t).getCenter(n);let i=0;for(let r=0,o=t.length;r<o;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ir.subVectors(t,this.center);let e=Ir.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(Ir,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(cc.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ir.copy(t.center).add(cc)),this.expandByPoint(Ir.copy(t.center).sub(cc))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},hp=0,Gn=new Re,hc=new gn,Xs=new X,Nn=new ns,Pr=new ns,on=new X,Li=class s extends fi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:hp++}),this.uuid=ao(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Yf(t)?zr:Or)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new se().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Gn.makeRotationFromQuaternion(t),this.applyMatrix4(Gn),this}rotateX(t){return Gn.makeRotationX(t),this.applyMatrix4(Gn),this}rotateY(t){return Gn.makeRotationY(t),this.applyMatrix4(Gn),this}rotateZ(t){return Gn.makeRotationZ(t),this.applyMatrix4(Gn),this}translate(t,e,n){return Gn.makeTranslation(t,e,n),this.applyMatrix4(Gn),this}scale(t,e,n){return Gn.makeScale(t,e,n),this.applyMatrix4(Gn),this}lookAt(t){return hc.lookAt(t),hc.updateMatrix(),this.applyMatrix4(hc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Xs).negate(),this.translate(Xs.x,Xs.y,Xs.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,r=t.length;i<r;i++){let o=t[i];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new cn(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&Qt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ns);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){ee("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new X(-1/0,-1/0,-1/0),new X(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let r=e[n];Nn.setFromBufferAttribute(r),this.morphTargetsRelative?(on.addVectors(this.boundingBox.min,Nn.min),this.boundingBox.expandByPoint(on),on.addVectors(this.boundingBox.max,Nn.max),this.boundingBox.expandByPoint(on)):(this.boundingBox.expandByPoint(Nn.min),this.boundingBox.expandByPoint(Nn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&ee('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new sr);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){ee("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new X,1/0);return}if(t){let n=this.boundingSphere.center;if(Nn.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){let a=e[r];Pr.setFromBufferAttribute(a),this.morphTargetsRelative?(on.addVectors(Nn.min,Pr.min),Nn.expandByPoint(on),on.addVectors(Nn.max,Pr.max),Nn.expandByPoint(on)):(Nn.expandByPoint(Pr.min),Nn.expandByPoint(Pr.max))}Nn.getCenter(n);let i=0;for(let r=0,o=t.count;r<o;r++)on.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(on));if(e)for(let r=0,o=e.length;r<o;r++){let a=e[r],c=this.morphTargetsRelative;for(let l=0,h=a.count;l<h;l++)on.fromBufferAttribute(a,l),c&&(Xs.fromBufferAttribute(t,l),on.add(Xs)),i=Math.max(i,n.distanceToSquared(on))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&ee('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){ee("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,r=e.uv,o=this.getAttribute("tangent");(o===void 0||o.count!==n.count)&&(o=new di(new Float32Array(4*n.count),4),this.setAttribute("tangent",o));let a=[],c=[],l=new Uint8Array(n.count);for(let k=0;k<n.count;k++)a[k]=new X,c[k]=new X;let h=new X,d=new X,u=new X,f=new he,g=new he,_=new he,p=new X,m=new X;function x(k,N,F){l[k]=l[N]=l[F]=1,h.fromBufferAttribute(n,k),d.fromBufferAttribute(n,N),u.fromBufferAttribute(n,F),f.fromBufferAttribute(r,k),g.fromBufferAttribute(r,N),_.fromBufferAttribute(r,F),d.sub(h),u.sub(h),g.sub(f),_.sub(f);let U=1/(g.x*_.y-_.x*g.y);isFinite(U)&&(p.copy(d).multiplyScalar(_.y).addScaledVector(u,-g.y).multiplyScalar(U),m.copy(u).multiplyScalar(g.x).addScaledVector(d,-_.x).multiplyScalar(U),a[k].add(p),a[N].add(p),a[F].add(p),c[k].add(m),c[N].add(m),c[F].add(m))}let w=this.groups;w.length===0&&(w=[{start:0,count:t.count}]);for(let k=0,N=w.length;k<N;++k){let F=w[k],U=F.start,L=F.count;for(let C=U,B=U+L;C<B;C+=3)x(t.getX(C+0),t.getX(C+1),t.getX(C+2))}let v=new X,b=new X,M=new X,y=new X;function A(k){M.fromBufferAttribute(i,k),y.copy(M);let N=a[k];v.copy(N),v.sub(M.multiplyScalar(M.dot(N))).normalize(),b.crossVectors(y,N);let U=b.dot(c[k])<0?-1:1;o.setXYZW(k,v.x,v.y,v.z,U)}for(let k=0,N=n.count;k<N;++k)l[k]&&A(k);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new di(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let u=0,f=n.count;u<f;u++)n.setXYZ(u,0,0,0);let i=new X,r=new X,o=new X,a=new X,c=new X,l=new X,h=new X,d=new X;if(t)for(let u=0,f=t.count;u<f;u+=3){let g=t.getX(u+0),_=t.getX(u+1),p=t.getX(u+2);i.fromBufferAttribute(e,g),r.fromBufferAttribute(e,_),o.fromBufferAttribute(e,p),h.subVectors(o,r),d.subVectors(i,r),h.cross(d),a.fromBufferAttribute(n,g),c.fromBufferAttribute(n,_),l.fromBufferAttribute(n,p),a.add(h),c.add(h),l.add(h),n.setXYZ(g,a.x,a.y,a.z),n.setXYZ(_,c.x,c.y,c.z),n.setXYZ(p,l.x,l.y,l.z)}else for(let u=0,f=e.count;u<f;u+=3)i.fromBufferAttribute(e,u+0),r.fromBufferAttribute(e,u+1),o.fromBufferAttribute(e,u+2),h.subVectors(o,r),d.subVectors(i,r),h.cross(d),n.setXYZ(u+0,h.x,h.y,h.z),n.setXYZ(u+1,h.x,h.y,h.z),n.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)on.fromBufferAttribute(t,e),on.normalize(),t.setXYZ(e,on.x,on.y,on.z)}toNonIndexed(){function t(a,c){let l=a.array,h=a.itemSize,d=a.normalized,u=new l.constructor(c.length*h),f=0,g=0;for(let _=0,p=c.length;_<p;_++){a.isInterleavedBufferAttribute?f=c[_]*a.data.stride+a.offset:f=c[_]*h;for(let m=0;m<h;m++)u[g++]=l[f++]}return new di(u,h,d)}if(this.index===null)return Qt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new s,n=this.index.array,i=this.attributes;for(let a in i){let c=i[a],l=t(c,n);e.setAttribute(a,l)}let r=this.morphAttributes;for(let a in r){let c=[],l=r[a];for(let h=0,d=l.length;h<d;h++){let u=l[h],f=t(u,n);c.push(f)}e.morphAttributes[a]=c}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,c=o.length;a<c;a++){let l=o[a];e.addGroup(l.start,l.count,l.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let c in n){let l=n[c];t.data.attributes[c]=l.toJSON(t.data)}let i={},r=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let d=0,u=l.length;d<u;d++){let f=l[d];h.push(f.toJSON(t.data))}h.length>0&&(i[c]=h,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let l in i){let h=i[l];this.setAttribute(l,h.clone(e))}let r=t.morphAttributes;for(let l in r){let h=[],d=r[l];for(let u=0,f=d.length;u<f;u++)h.push(d[u].clone(e));this.morphAttributes[l]=h}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let l=0,h=o.length;l<h;l++){let d=o[l];this.addGroup(d.start,d.count,d.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var uc=new X,up=new X,dp=new se,Rn=class{constructor(t=new X(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,i){return this.normal.set(t,e,n),this.constant=i,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let i=uc.subVectors(n,e).cross(up.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(i,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){let i=t.delta(uc),r=this.normal.dot(i);if(r===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let o=-(t.start.dot(this.normal)+this.constant)/r;return n===!0&&(o<0||o>1)?null:e.copy(t.start).addScaledVector(i,o)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||dp.getNormalMatrix(t),i=this.coplanarPoint(uc).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},fp=0,Di=class extends fi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:fp++}),this.uuid=ao(),this.name="",this.type="Material",this.blending=lr,this.side=as,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Tc,this.blendDst=Cc,this.blendEquation=ws,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Zt(0,0,0),this.blendAlpha=0,this.depthFunc=js,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Xu,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ko,this.stencilZFail=Ko,this.stencilZPass=Ko,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){Qt(`Material: parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){Qt(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector2&&n&&n.isVector2||i&&i.isEuler&&n&&n.isEuler||i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(r){let o=[];for(let a in r){let c=r[a];delete c.metadata,o.push(c)}return o}if(e){let r=i(t.textures),o=i(t.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new Zt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new Rn().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new he().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new he().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let i=e.length;n=new Array(i);for(let r=0;r!==i;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}};var Ci=new X,dc=new X,Oo=new X,zo=new X,kr=class{constructor(t=new X,e=new X(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Ci)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=Ci.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Ci.copy(this.origin).addScaledVector(this.direction,e),Ci.distanceToSquared(t))}distanceSqToSegment(t,e,n,i){dc.copy(t).add(e).multiplyScalar(.5),Oo.copy(e).sub(t).normalize(),zo.copy(this.origin).sub(dc);let r=t.distanceTo(e)*.5,o=-this.direction.dot(Oo),a=zo.dot(this.direction),c=-zo.dot(Oo),l=zo.lengthSq(),h=Math.abs(1-o*o),d,u,f,g;if(h>0)if(d=o*c-a,u=o*a-c,g=r*h,d>=0)if(u>=-g)if(u<=g){let _=1/h;d*=_,u*=_,f=d*(d+o*u+2*a)+u*(o*d+u+2*c)+l}else u=r,d=Math.max(0,-(o*u+a)),f=-d*d+u*(u+2*c)+l;else u=-r,d=Math.max(0,-(o*u+a)),f=-d*d+u*(u+2*c)+l;else u<=-g?(d=Math.max(0,-(-o*r+a)),u=d>0?-r:Math.min(Math.max(-r,-c),r),f=-d*d+u*(u+2*c)+l):u<=g?(d=0,u=Math.min(Math.max(-r,-c),r),f=u*(u+2*c)+l):(d=Math.max(0,-(o*r+a)),u=d>0?r:Math.min(Math.max(-r,-c),r),f=-d*d+u*(u+2*c)+l);else u=o>0?-r:r,d=Math.max(0,-(o*u+a)),f=-d*d+u*(u+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,d),i&&i.copy(dc).addScaledVector(Oo,u),f}intersectSphere(t,e){if(t.radius<0)return null;Ci.subVectors(t.center,this.origin);let n=Ci.dot(this.direction),i=Ci.dot(Ci)-n*n,r=t.radius*t.radius;if(i>r)return null;let o=Math.sqrt(r-i),a=n-o,c=n+o;return c<0?null:a<0?this.at(c,e):this.at(a,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,i,r,o,a,c,l=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,u=this.origin;return l>=0?(n=(t.min.x-u.x)*l,i=(t.max.x-u.x)*l):(n=(t.max.x-u.x)*l,i=(t.min.x-u.x)*l),h>=0?(r=(t.min.y-u.y)*h,o=(t.max.y-u.y)*h):(r=(t.max.y-u.y)*h,o=(t.min.y-u.y)*h),n>o||r>i||((r>n||isNaN(n))&&(n=r),(o<i||isNaN(i))&&(i=o),d>=0?(a=(t.min.z-u.z)*d,c=(t.max.z-u.z)*d):(a=(t.max.z-u.z)*d,c=(t.min.z-u.z)*d),n>c||a>i)||((a>n||n!==n)&&(n=a),(c<i||i!==i)&&(i=c),i<0)?null:this.at(n>=0?n:i,e)}intersectsBox(t){return this.intersectBox(t,Ci)!==null}intersectTriangle(t,e,n,i,r){let o=this.origin,a=this.direction,c=a.x,l=a.y,h=a.z,d=t.x-o.x,u=t.y-o.y,f=t.z-o.z,g=e.x-o.x,_=e.y-o.y,p=e.z-o.z,m=n.x-o.x,x=n.y-o.y,w=n.z-o.z,v=Math.abs(c),b=Math.abs(l),M=Math.abs(h),y,A,k,N,F,U,L,C,B,O,G,Y;if(v>=b&&v>=M?(k=c,U=d,B=g,Y=m,c>=0?(y=l,A=h,N=u,F=f,L=_,C=p,O=x,G=w):(y=h,A=l,N=f,F=u,L=p,C=_,O=w,G=x)):b>=M?(k=l,U=u,B=_,Y=x,l>=0?(y=h,A=c,N=f,F=d,L=p,C=g,O=w,G=m):(y=c,A=h,N=d,F=f,L=g,C=p,O=m,G=w)):(k=h,U=f,B=p,Y=w,h>=0?(y=c,A=l,N=d,F=u,L=g,C=_,O=m,G=x):(y=l,A=c,N=u,F=d,L=_,C=g,O=x,G=m)),k===0)return null;let W=y/k,Z=A/k,et=1/k,K=N-W*U,xt=F-Z*U,tt=L-W*B,dt=C-Z*B,Rt=O-W*Y,Nt=G-Z*Y,Tt=Rt*dt-Nt*tt,Ct=K*Nt-xt*Rt,Xt=tt*xt-dt*K;if(i){if(Tt<0||Ct<0||Xt<0)return null}else if((Tt<0||Ct<0||Xt<0)&&(Tt>0||Ct>0||Xt>0))return null;let Yt=Tt+Ct+Xt;if(Yt===0)return null;let jt=et*(Tt*U+Ct*B+Xt*Y);return(Yt>0?jt<0:jt>0)?null:this.at(jt/Yt,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},ti=class extends Di{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Zt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Fi,this.combine=Rc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},au=new Re,vs=new kr,ko=new sr,lu=new X,Vo=new X,Go=new X,Ho=new X,fc=new X,Wo=new X,cu=new X,qo=new X,Ze=class extends gn{constructor(t=new Li,e=new ti){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){let a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){let n=this.geometry,i=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;e.fromBufferAttribute(i,t);let a=this.morphTargetInfluences;if(r&&a){Wo.set(0,0,0);for(let c=0,l=r.length;c<l;c++){let h=a[c],d=r[c];h!==0&&(fc.fromBufferAttribute(d,t),o?Wo.addScaledVector(fc,h):Wo.addScaledVector(fc.sub(e),h))}e.add(Wo)}return e}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,i=this.material,r=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),ko.copy(n.boundingSphere),ko.applyMatrix4(r),vs.copy(t.ray).recast(t.near),!(ko.containsPoint(vs.origin)===!1&&(vs.intersectSphere(ko,lu)===null||vs.origin.distanceToSquared(lu)>(t.far-t.near)**2))&&(au.copy(r).invert(),vs.copy(t.ray).applyMatrix4(au),!(n.boundingBox!==null&&vs.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,vs)))}_computeIntersections(t,e,n){let i,r=this.geometry,o=this.material,a=r.index,c=r.attributes.position,l=r.attributes.uv,h=r.attributes.uv1,d=r.attributes.normal,u=r.groups,f=r.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,_=u.length;g<_;g++){let p=u[g],m=o[p.materialIndex],x=Math.max(p.start,f.start),w=Math.min(a.count,Math.min(p.start+p.count,f.start+f.count));for(let v=x,b=w;v<b;v+=3){let M=a.getX(v),y=a.getX(v+1),A=a.getX(v+2);i=Xo(this,m,t,n,l,h,d,M,y,A),i&&(i.faceIndex=Math.floor(v/3),i.face.materialIndex=p.materialIndex,e.push(i))}}else{let g=Math.max(0,f.start),_=Math.min(a.count,f.start+f.count);for(let p=g,m=_;p<m;p+=3){let x=a.getX(p),w=a.getX(p+1),v=a.getX(p+2);i=Xo(this,o,t,n,l,h,d,x,w,v),i&&(i.faceIndex=Math.floor(p/3),e.push(i))}}else if(c!==void 0)if(Array.isArray(o))for(let g=0,_=u.length;g<_;g++){let p=u[g],m=o[p.materialIndex],x=Math.max(p.start,f.start),w=Math.min(c.count,Math.min(p.start+p.count,f.start+f.count));for(let v=x,b=w;v<b;v+=3){let M=v,y=v+1,A=v+2;i=Xo(this,m,t,n,l,h,d,M,y,A),i&&(i.faceIndex=Math.floor(v/3),i.face.materialIndex=p.materialIndex,e.push(i))}}else{let g=Math.max(0,f.start),_=Math.min(c.count,f.start+f.count);for(let p=g,m=_;p<m;p+=3){let x=p,w=p+1,v=p+2;i=Xo(this,o,t,n,l,h,d,x,w,v),i&&(i.faceIndex=Math.floor(p/3),e.push(i))}}}};function pp(s,t,e,n,i,r,o,a){let c;if(t.side===ln?c=n.intersectTriangle(o,r,i,!0,a):c=n.intersectTriangle(i,r,o,t.side===as,a),c===null)return null;qo.copy(a),qo.applyMatrix4(s.matrixWorld);let l=e.ray.origin.distanceTo(qo);return l<e.near||l>e.far?null:{distance:l,point:qo.clone(),object:s}}function Xo(s,t,e,n,i,r,o,a,c,l){s.getVertexPosition(a,Vo),s.getVertexPosition(c,Go),s.getVertexPosition(l,Ho);let h=pp(s,t,e,n,Vo,Go,Ho,cu);if(h){let d=new X;es.getBarycoord(cu,Vo,Go,Ho,d),i&&(h.uv=es.getInterpolatedAttribute(i,a,c,l,d,new he)),r&&(h.uv1=es.getInterpolatedAttribute(r,a,c,l,d,new he)),o&&(h.normal=es.getInterpolatedAttribute(o,a,c,l,d,new X),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let u={a,b:c,c:l,normal:new X,materialIndex:0};es.getNormal(Vo,Go,Ho,u.normal),h.face=u,h.barycoord=d}return h}var fa=class extends Sn{constructor(t=null,e=1,n=1,i,r,o,a,c,l=an,h=an,d,u){super(null,o,a,c,l,h,i,r,d,u),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Ms=new sr,mp=new he(.5,.5),Yo=new X,is=class{constructor(t=new Rn,e=new Rn,n=new Rn,i=new Rn,r=new Rn,o=new Rn){this.planes=[t,e,n,i,r,o]}set(t,e,n,i,r,o){let a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(n),a[3].copy(i),a[4].copy(r),a[5].copy(o),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=Hn,n=!1){let i=this.planes,r=t.elements,o=r[0],a=r[1],c=r[2],l=r[3],h=r[4],d=r[5],u=r[6],f=r[7],g=r[8],_=r[9],p=r[10],m=r[11],x=r[12],w=r[13],v=r[14],b=r[15];if(i[0].setComponents(l-o,f-h,m-g,b-x).normalize(),i[1].setComponents(l+o,f+h,m+g,b+x).normalize(),i[2].setComponents(l+a,f+d,m+_,b+w).normalize(),i[3].setComponents(l-a,f-d,m-_,b-w).normalize(),n)i[4].setComponents(c,u,p,v).normalize(),i[5].setComponents(l-c,f-u,m-p,b-v).normalize();else if(i[4].setComponents(l-c,f-u,m-p,b-v).normalize(),e===Hn)i[5].setComponents(l+c,f+u,m+p,b+v).normalize();else if(e===Ks)i[5].setComponents(c,u,p,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Ms.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Ms.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Ms)}intersectsSprite(t){Ms.center.set(0,0,0);let e=mp.distanceTo(t.center);return Ms.radius=.7071067811865476+e,Ms.applyMatrix4(t.matrixWorld),this.intersectsSphere(Ms)}intersectsSphere(t){let e=this.planes,n=t.center,i=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<i)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let i=e[n];if(Yo.x=i.normal.x>0?t.max.x:t.min.x,Yo.y=i.normal.y>0?t.max.y:t.min.y,Yo.z=i.normal.z>0?t.max.z:t.min.z,i.distanceToPoint(Yo)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},hu=new Re,pa=class s{constructor(){this.coordinateSystem=Hn,this._frustums=[],this._count=0}setFromArrayCamera(t){let e=t.cameras,n=this._frustums;for(let i=0;i<e.length;i++){let r=e[i];hu.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[i]===void 0&&(n[i]=new is),n[i].setFromProjectionMatrix(hu,r.coordinateSystem,r.reversedDepth)}return this._count=e.length,this}getFrustum(t){return this._frustums[t]}intersectsObject(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsObject(t))return!0;return!1}intersectsSprite(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSprite(t))return!0;return!1}intersectsSphere(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSphere(t))return!0;return!1}intersectsBox(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsBox(t))return!0;return!1}containsPoint(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].containsPoint(t))return!0;return!1}copy(t){this.coordinateSystem=t.coordinateSystem;let e=this._frustums,n=t._frustums;for(let i=0;i<t._count;i++)e[i]===void 0&&(e[i]=new is),e[i].copy(n[i]);return this._count=t._count,this}clone(){return new s().copy(this)}};var Vr=class extends Sn{constructor(t=[],e=Es,n,i,r,o,a,c,l,h){super(t,e,n,i,r,o,a,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},wn=class extends Sn{constructor(t,e,n,i,r,o,a,c,l){super(t,e,n,i,r,o,a,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}};var Ni=class extends Sn{constructor(t,e,n=ni,i,r,o,a=an,c=an,l,h=Pi,d=1){if(h!==Pi&&h!==Oi)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let u={width:t,height:e,depth:d};super(u,i,r,o,a,c,h,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new tr(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return e.compareFunction=this.compareFunction,e}},Gr=class extends Ni{constructor(t,e=ni,n=Es,i,r,o=an,a=an,c,l=Pi){let h={width:t,height:t,depth:1},d=[h,h,h,h,h,h];super(t,t,e,n,i,r,o,a,c,l),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(t){this.image=t}},Hr=class extends Sn{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}},ei=class s extends Li{constructor(t=1,e=1,n=1,i=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:r,depthSegments:o};let a=this;i=Math.floor(i),r=Math.floor(r),o=Math.floor(o);let c=[],l=[],h=[],d=[],u=0,f=0;g("z","y","x",-1,-1,n,e,t,o,r,0),g("z","y","x",1,-1,n,e,-t,o,r,1),g("x","z","y",1,1,t,n,e,i,o,2),g("x","z","y",1,-1,t,n,-e,i,o,3),g("x","y","z",1,-1,t,e,n,i,r,4),g("x","y","z",-1,-1,t,e,-n,i,r,5),this.setIndex(c),this.setAttribute("position",new cn(l,3)),this.setAttribute("normal",new cn(h,3)),this.setAttribute("uv",new cn(d,2));function g(_,p,m,x,w,v,b,M,y,A,k){let N=v/y,F=b/A,U=v/2,L=b/2,C=M/2,B=y+1,O=A+1,G=0,Y=0,W=new X;for(let Z=0;Z<O;Z++){let et=Z*F-L;for(let K=0;K<B;K++){let xt=K*N-U;W[_]=xt*x,W[p]=et*w,W[m]=C,l.push(W.x,W.y,W.z),W[_]=0,W[p]=0,W[m]=M>0?1:-1,h.push(W.x,W.y,W.z),d.push(K/y),d.push(1-Z/A),G+=1}}for(let Z=0;Z<A;Z++)for(let et=0;et<y;et++){let K=u+et+B*Z,xt=u+et+B*(Z+1),tt=u+(et+1)+B*(Z+1),dt=u+(et+1)+B*Z;c.push(K,xt,dt),c.push(xt,tt,dt),Y+=6}a.addGroup(f,Y,k),f+=Y,u+=G}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};var Bi=class s extends Li{constructor(t=1,e=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:i};let r=t/2,o=e/2,a=Math.floor(n),c=Math.floor(i),l=a+1,h=c+1,d=t/a,u=e/c,f=[],g=[],_=[],p=[];for(let m=0;m<h;m++){let x=m*u-o;for(let w=0;w<l;w++){let v=w*d-r;g.push(v,-x,0),_.push(0,0,1),p.push(w/a),p.push(1-m/c)}}for(let m=0;m<c;m++)for(let x=0;x<a;x++){let w=x+l*m,v=x+l*(m+1),b=x+1+l*(m+1),M=x+1+l*m;f.push(w,v,M),f.push(v,b,M)}this.setIndex(f),this.setAttribute("position",new cn(g,3)),this.setAttribute("normal",new cn(_,3)),this.setAttribute("uv",new cn(p,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.width,t.height,t.widthSegments,t.heightSegments)}};var Wr=class s extends Li{constructor(t=1,e=32,n=16,i=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:i,phiLength:r,thetaStart:o,thetaLength:a},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));let c=Math.min(o+a,Math.PI),l=0,h=[],d=new X,u=new X,f=[],g=[],_=[],p=[];for(let m=0;m<=n;m++){let x=[],w=m/n,v=o+w*a,b=t*Math.cos(v),M=Math.sqrt(t*t-b*b),y=0;m===0&&o===0?y=.5/e:m===n&&c===Math.PI&&(y=-.5/e);for(let A=0;A<=e;A++){let k=A/e,N=i+k*r;d.x=-M*Math.cos(N),d.y=b,d.z=M*Math.sin(N),g.push(d.x,d.y,d.z),u.copy(d).normalize(),_.push(u.x,u.y,u.z),p.push(k+y,1-w),x.push(l++)}h.push(x)}for(let m=0;m<n;m++)for(let x=0;x<e;x++){let w=h[m][x+1],v=h[m][x],b=h[m+1][x],M=h[m+1][x+1];(m!==0||o>0)&&f.push(w,v,M),(m!==n-1||c<Math.PI)&&f.push(v,b,M)}this.setIndex(f),this.setAttribute("position",new cn(g,3)),this.setAttribute("normal",new cn(_,3)),this.setAttribute("uv",new cn(p,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};var qr=class extends Di{constructor(t){super(),this.isShadowMaterial=!0,this.type="ShadowMaterial",this.color=new Zt(0),this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.fog=t.fog,this}};function Ts(s){let t={};for(let e in s){t[e]={};for(let n in s[e]){let i=s[e][n];if(uu(i))i.isRenderTargetTexture?(Qt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(uu(i[0])){let r=[];for(let o=0,a=i.length;o<a;o++)r[o]=i[o].clone();t[e][n]=r}else t[e][n]=i.slice();else t[e][n]=i}}return t}function xn(s){let t={};for(let e=0;e<s.length;e++){let n=Ts(s[e]);for(let i in n)t[i]=n[i]}return t}function uu(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function gp(s){let t=[];for(let e=0;e<s.length;e++)t.push(s[e].clone());return t}function Zc(s){let t=s.getRenderTarget();return t===null?s.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:pe.workingColorSpace}var rd={clone:Ts,merge:xn},xp=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,yp=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,pi=class extends Di{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=xp,this.fragmentShader=yp,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Ts(t.uniforms),this.uniformsGroups=gp(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this.defaultAttributeValues=Object.assign({},t.defaultAttributeValues),this.index0AttributeName=t.index0AttributeName,this.uniformsNeedUpdate=t.uniformsNeedUpdate,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let i in this.uniforms){let o=this.uniforms[i].value;o&&o.isTexture?e.uniforms[i]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[i]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[i]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[i]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[i]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[i]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[i]={type:"m4",value:o.toArray()}:e.uniforms[i]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}fromJSON(t,e){if(super.fromJSON(t,e),t.uniforms!==void 0)for(let n in t.uniforms){let i=t.uniforms[n];switch(this.uniforms[n]={},i.type){case"t":this.uniforms[n].value=e[i.value]||null;break;case"c":this.uniforms[n].value=new Zt().setHex(i.value);break;case"v2":this.uniforms[n].value=new he().fromArray(i.value);break;case"v3":this.uniforms[n].value=new X().fromArray(i.value);break;case"v4":this.uniforms[n].value=new Ue().fromArray(i.value);break;case"m3":this.uniforms[n].value=new se().fromArray(i.value);break;case"m4":this.uniforms[n].value=new Re().fromArray(i.value);break;default:this.uniforms[n].value=i.value}}if(t.defines!==void 0&&(this.defines=t.defines),t.vertexShader!==void 0&&(this.vertexShader=t.vertexShader),t.fragmentShader!==void 0&&(this.fragmentShader=t.fragmentShader),t.glslVersion!==void 0&&(this.glslVersion=t.glslVersion),t.extensions!==void 0)for(let n in t.extensions)this.extensions[n]=t.extensions[n];return t.lights!==void 0&&(this.lights=t.lights),t.clipping!==void 0&&(this.clipping=t.clipping),this}},ma=class extends pi{constructor(t){super(t),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},Xr=class extends Di{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Zt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Zt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=gl,this.normalScale=new he(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Fi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};var ga=class extends Di{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Wu,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},xa=class extends Di{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function Ys(s,t){return!s||s.constructor===t?s:typeof t.BYTES_PER_ELEMENT=="number"?new t(s):Array.prototype.slice.call(s)}function $o(s){return s!==void 0&&s.inTangents!==void 0&&s.outTangents!==void 0}var ss=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],r=e[n-1];n:{t:{let o;e:{i:if(!(t<i)){for(let a=n+2;;){if(i===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=i,i=e[++n],t<i)break t}o=e.length;break e}if(!(t>=r)){let a=e[1];t<a&&(n=2,r=a);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(i=r,r=e[--n-1],t>=r)break t}o=n,n=0;break e}break n}for(;n<o;){let a=n+o>>>1;t<e[a]?o=a:n=a+1}if(i=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=t*i;for(let o=0;o!==i;++o)e[o]=n[r+o];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},ya=class extends ss{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:gc,endingEnd:gc}}intervalChanged_(t,e,n){let i=this.parameterPositions,r=t-2,o=t+1,a=i[r],c=i[o];if(a===void 0)switch(this.getSettings_().endingStart){case xc:r=t,a=2*e-n;break;case yc:r=i.length-2,a=e+i[r]-i[r+1];break;default:r=t,a=n}if(c===void 0)switch(this.getSettings_().endingEnd){case xc:o=t,c=2*n-e;break;case yc:o=1,c=n+i[1]-i[0];break;default:o=t-1,c=e}let l=(n-e)*.5,h=this.valueSize;this._weightPrev=l/(e-a),this._weightNext=l/(c-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,h=this._offsetPrev,d=this._offsetNext,u=this._weightPrev,f=this._weightNext,g=(n-e)/(i-e),_=g*g,p=_*g,m=-u*p+2*u*_-u*g,x=(1+u)*p+(-1.5-2*u)*_+(-.5+u)*g+1,w=(-1-f)*p+(1.5+f)*_+.5*g,v=f*p-f*_;for(let b=0;b!==a;++b)r[b]=m*o[h+b]+x*o[l+b]+w*o[c+b]+v*o[d+b];return r}},_a=class extends ss{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,h=(n-e)/(i-e),d=1-h;for(let u=0;u!==a;++u)r[u]=o[l+u]*d+o[c+u]*h;return r}},va=class extends ss{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},Ma=class extends ss{interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,h=this.inTangents,d=this.outTangents;if(!h||!d){let g=(n-e)/(i-e),_=1-g;for(let p=0;p!==a;++p)r[p]=o[l+p]*_+o[c+p]*g;return r}let u=a*2,f=t-1;for(let g=0;g!==a;++g){let _=o[l+g],p=o[c+g],m=f*u+g*2,x=d[m],w=d[m+1],v=t*u+g*2,b=h[v],M=h[v+1],y=vp(n,e,x,b,i);r[g]=od(y,_,w,M,p)}return r}};function od(s,t,e,n,i){let r=1-s;return r*r*r*t+3*r*r*s*e+3*r*s*s*n+s*s*s*i}function _p(s,t,e,n,i){let r=1-s;return 3*r*r*(e-t)+6*r*s*(n-e)+3*s*s*(i-n)}function vp(s,t,e,n,i){let r=(s-t)/(i-t);for(let o=0;o<8;o++){let a=od(r,t,e,n,i)-s;if(Math.abs(a)<1e-10)break;let c=_p(r,t,e,n,i);if(Math.abs(c)<1e-10)break;r=Math.max(0,Math.min(1,r-a/c))}return r}var Un=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Ys(e,this.TimeBufferType),this.values=Ys(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:Ys(t.times,Array),values:Ys(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),$o(t.settings)&&(n.settings={inTangents:Ys(t.settings.inTangents,Array),outTangents:Ys(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new va(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new _a(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new ya(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new Ma(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case Lr:e=this.InterpolantFactoryMethodDiscrete;break;case la:e=this.InterpolantFactoryMethodLinear;break;case jo:e=this.InterpolantFactoryMethodSmooth;break;case mc:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Qt("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Lr;case this.InterpolantFactoryMethodLinear:return la;case this.InterpolantFactoryMethodSmooth:return jo;case this.InterpolantFactoryMethodBezier:return mc}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;$o(this.settings)&&(du(this.settings.inTangents,t),du(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;$o(this.settings)&&(fu(this.settings.inTangents,t),fu(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,r=0,o=i-1;for(;r!==i&&n[r]<t;)++r;for(;o!==-1&&n[o]>e;)--o;if(++o,r!==0||o!==i){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(ee("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,r=n.length;r===0&&(ee("KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==r;a++){let c=n[a];if(typeof c=="number"&&isNaN(c)){ee("KeyframeTrack: Time is not a valid number.",this,a,c),t=!1;break}if(o!==null&&o>c){ee("KeyframeTrack: Out of order keys.",this,a,c,o),t=!1;break}o=c}if(i!==void 0&&$f(i))for(let a=0,c=i.length;a!==c;++a){let l=i[a];if(isNaN(l)){ee("KeyframeTrack: Value is not a valid number.",this,a,l),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===jo,r=t.length-1,o=1;for(let a=1;a<r;++a){let c=!1,l=t[a],h=t[a+1];if(l!==h&&(a!==1||l!==t[0]))if(i)c=!0;else{let d=a*n,u=d-n,f=d+n;for(let g=0;g!==n;++g){let _=e[d+g];if(_!==e[u+g]||_!==e[f+g]){c=!0;break}}}if(c){if(a!==o){t[o]=t[a];let d=a*n,u=o*n;for(let f=0;f!==n;++f)e[u+f]=e[d+f]}++o}}if(r>0){t[o]=t[r];for(let a=r*n,c=o*n,l=0;l!==n;++l)e[c+l]=e[a+l];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,$o(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};function du(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]+=t}function fu(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]*=t}Un.prototype.ValueTypeName="";Un.prototype.TimeBufferType=Float32Array;Un.prototype.ValueBufferType=Float32Array;Un.prototype.DefaultInterpolation=la;var rs=class extends Un{constructor(t,e,n){super(t,e,n)}};rs.prototype.ValueTypeName="bool";rs.prototype.ValueBufferType=Array;rs.prototype.DefaultInterpolation=Lr;rs.prototype.InterpolantFactoryMethodLinear=void 0;rs.prototype.InterpolantFactoryMethodSmooth=void 0;var ba=class extends Un{constructor(t,e,n,i){super(t,e,n,i)}};ba.prototype.ValueTypeName="color";var Sa=class extends Un{constructor(t,e,n,i){super(t,e,n,i)}};Sa.prototype.ValueTypeName="number";var wa=class extends ss{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=(n-e)/(i-e),l=t*a;for(let h=l+a;l!==h;l+=4)Ne.slerpFlat(r,0,o,l-a,o,l,c);return r}},Yr=class extends Un{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new wa(this.times,this.values,this.getValueSize(),t)}};Yr.prototype.ValueTypeName="quaternion";Yr.prototype.InterpolantFactoryMethodSmooth=void 0;var os=class extends Un{constructor(t,e,n){super(t,e,n)}};os.prototype.ValueTypeName="string";os.prototype.ValueBufferType=Array;os.prototype.DefaultInterpolation=Lr;os.prototype.InterpolantFactoryMethodLinear=void 0;os.prototype.InterpolantFactoryMethodSmooth=void 0;var Ea=class extends Un{constructor(t,e,n,i){super(t,e,n,i)}};Ea.prototype.ValueTypeName="vector";var Aa=class{constructor(t,e,n){let i=this,r=!1,o=0,a=0,c,l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(h){a++,r===!1&&i.onStart!==void 0&&i.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,i.onProgress!==void 0&&i.onProgress(h,o,a),o===a&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,d){return l.push(h,d),this},this.removeHandler=function(h){let d=l.indexOf(h);return d!==-1&&l.splice(d,2),this},this.getHandler=function(h){for(let d=0,u=l.length;d<u;d+=2){let f=l[d],g=l[d+1];if(f.global&&(f.lastIndex=0),f.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},ad=new Aa,Ta=class{constructor(t){this.manager=t!==void 0?t:ad,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,r){n.load(t,i,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};Ta.DEFAULT_MATERIAL_NAME="__DEFAULT";var $r=class extends gn{static registerNode(t){this.prototype._lightNode=t}constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Zt(t),this.intensity=e}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,e}},Jr=class extends $r{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(gn.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Zt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}toJSON(t){let e=super.toJSON(t);return e.object.groundColor=this.groundColor.getHex(),e}},pc=new Re,pu=new X,mu=new X,Ca=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new he(512,512),this.mapType=In,this.map=null,this.mapPass=null,this.matrix=new Re,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new is,this._frameExtents=new he(1,1),this._viewportCount=1,this._viewports=[new Ue(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera;pu.setFromMatrixPosition(t.matrixWorld),e.position.copy(pu),mu.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(mu),e.updateMatrixWorld(),this._updateMatrix(e,this.matrix,this._frustum)}_updateMatrix(t,e,n,i){pc.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),n.setFromProjectionMatrix(pc,t.coordinateSystem,t.reversedDepth);let r=this._frameExtents,o=i?i.z/r.x:1,a=i?i.w/r.y:1,c=i?i.x/r.x:0,l=i?i.y/r.y:0;t.coordinateSystem===Ks||t.reversedDepth?e.set(.5*o,0,0,.5*o+c,0,.5*a,0,.5*a+l,0,0,1,0,0,0,0,1):e.set(.5*o,0,0,.5*o+c,0,.5*a,0,.5*a+l,0,0,.5,.5,0,0,0,1),e.multiply(pc)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this.mapType=t.mapType,this.biasNode=t.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return t.intensity=this.intensity,t.bias=this.bias,t.normalBias=this.normalBias,t.radius=this.radius,t.blurSamples=this.blurSamples,t.mapSize=this.mapSize.toArray(),t.mapType=this.mapType,t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}},Jo=new X,Zo=new Ne,hi=new X,Zr=class extends gn{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Re,this.projectionMatrix=new Re,this.projectionMatrixInverse=new Re,this.coordinateSystem=Hn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorld.decompose(Jo,Zo,hi),hi.x===1&&hi.y===1&&hi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Jo,Zo,hi.set(1,1,1)).invert()}updateWorldMatrix(t,e,n=!1){super.updateWorldMatrix(t,e,n),this.matrixWorld.decompose(Jo,Zo,hi),hi.x===1&&hi.y===1&&hi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Jo,Zo,hi.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},ts=new X,gu=new he,xu=new he,Mn=class extends Zr{constructor(t=50,e=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=ca*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(Yl*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return ca*2*Math.atan(Math.tan(Yl*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){ts.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(ts.x,ts.y).multiplyScalar(-t/ts.z),ts.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ts.x,ts.y).multiplyScalar(-t/ts.z)}getViewSize(t,e){return this.getViewBounds(t,gu,xu),e.subVectors(xu,gu)}setViewOffset(t,e,n,i,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(Yl*.5*this.fov)/this.zoom,n=2*e,i=this.aspect*n,r=-.5*i,o=this.view;if(this.view!==null&&this.view.enabled){let c=o.fullWidth,l=o.fullHeight;r+=o.offsetX*i/c,e-=o.offsetY*n/l,i*=o.width/c,n*=o.height/l}let a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+i,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}};var jr=class extends Zr{constructor(t=-1,e=1,n=1,i=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=i,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,i,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2,r=n-t,o=n+t,a=i+e,c=i-e;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,o=r+l*this.view.width,a-=h*this.view.offsetY,c=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},_c=class extends Ca{constructor(){super(new jr(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},rr=class extends $r{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(gn.DEFAULT_UP),this.updateMatrix(),this.target=new gn,this.shadow=new _c}dispose(){super.dispose(),this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.shadow=this.shadow.toJSON(),e.object.target=this.target.uuid,e}};var $s=-90,Js=1,or=class extends gn{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let i=new Mn($s,Js,t,e);i.layers=this.layers,this.add(i);let r=new Mn($s,Js,t,e);r.layers=this.layers,this.add(r);let o=new Mn($s,Js,t,e);o.layers=this.layers,this.add(o);let a=new Mn($s,Js,t,e);a.layers=this.layers,this.add(a);let c=new Mn($s,Js,t,e);c.layers=this.layers,this.add(c);let l=new Mn($s,Js,t,e);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,i,r,o,a,c]=e;for(let l of e)this.remove(l);if(t===Hn)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===Ks)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let l of e)this.add(l),l.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,c,l,h]=this.children,d=t.getRenderTarget(),u=t.getActiveCubeFace(),f=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let _=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let p=!1;t.isWebGLRenderer===!0?p=t.state.buffers.depth.getReversed():p=t.reversedDepthBuffer,t.setRenderTarget(n,0,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,r),t.setRenderTarget(n,1,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,o),t.setRenderTarget(n,2,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,a),t.setRenderTarget(n,3,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,c),t.setRenderTarget(n,4,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,l),n.texture.mipmapsAutoUpdate=_,t.setRenderTarget(n,5,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,h),t.setRenderTarget(d,u,f),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},Ra=class extends Mn{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t,this.perCameraFrustumCulled=!1}};var jc="\\[\\]\\.:\\/",Mp=new RegExp("["+jc+"]","g"),Kc="[^"+jc+"]",bp="[^"+jc.replace("\\.","")+"]",Sp=/((?:WC+[\/:])*)/.source.replace("WC",Kc),wp=/(WCOD+)?/.source.replace("WCOD",bp),Ep=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Kc),Ap=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Kc),Tp=new RegExp("^"+Sp+wp+Ep+Ap+"$"),Cp=["material","materials","bones","map"],vc=class{constructor(t,e,n){let i=n||De.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},De=class s{constructor(t,e,n){this.path=e,this.parsedPath=n||s.parseTrackName(e),this.node=s.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new s.Composite(t,e,n):new s(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Mp,"")}static parseTrackName(t){let e=Tp.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let r=n.nodeName.substring(i+1);Cp.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===e||a.uuid===e)return a;let c=n(a.children);if(c)return c}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,r=e.propertyIndex;if(t||(t=s.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Qt("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=e.objectIndex;switch(n){case"materials":if(!t.material){ee("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){ee("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){ee("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===l){l=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){ee("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){ee("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){ee("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(l!==void 0){if(t[l]===void 0){ee("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[l]}}let o=t[i];if(o===void 0){let l=e.nodeName;ee("PropertyBinding: Trying to update property for track: "+l+"."+i+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){ee("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){ee("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};De.Composite=vc;De.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};De.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};De.prototype.GetterByBindingType=[De.prototype._getValue_direct,De.prototype._getValue_array,De.prototype._getValue_arrayElement,De.prototype._getValue_toArray];De.prototype.SetterByBindingTypeAndVersioning=[[De.prototype._setValue_direct,De.prototype._setValue_direct_setNeedsUpdate,De.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[De.prototype._setValue_array,De.prototype._setValue_array_setNeedsUpdate,De.prototype._setValue_array_setMatrixWorldNeedsUpdate],[De.prototype._setValue_arrayElement,De.prototype._setValue_arrayElement_setNeedsUpdate,De.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[De.prototype._setValue_fromArray,De.prototype._setValue_fromArray_setNeedsUpdate,De.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var uM=new Float32Array(1);var yu=new Re,Kr=class{constructor(t,e,n=0,i=1/0){this.ray=new kr(t,e),this.near=n,this.far=i,this.camera=null,this.layers=new er,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,e){this.ray.set(t,e)}setFromCamera(t,e){e.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(e).sub(this.ray.origin).normalize(),this.camera=e):e.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,e.projectionMatrix.elements[14]).unproject(e),this.ray.direction.set(0,0,-1).transformDirection(e.matrixWorld),this.camera=e):ee("Raycaster: Unsupported camera type: "+e.type)}setFromXRController(t){return yu.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(yu),this}intersectObject(t,e=!0,n=[]){return Mc(t,this,n,e),n.sort(_u),n}intersectObjects(t,e=!0,n=[]){for(let i=0,r=t.length;i<r;i++)Mc(t[i],this,n,e);return n.sort(_u),n}};function _u(s,t){return s.distance-t.distance}function Mc(s,t,e,n){let i=!0;if(s.layers.test(t.layers)&&s.raycast(t,e)===!1&&(i=!1),i===!0&&n===!0){let r=s.children;for(let o=0,a=r.length;o<a;o++)Mc(r[o],t,e,!0)}}var sh=class sh{constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let r=this.elements;return r[0]=t,r[2]=e,r[1]=n,r[3]=i,this}};sh.prototype.isMatrix2=!0;var bc=sh;function Qc(s,t,e,n){let i=Rp(n);switch(e){case Vc:return s*t;case Hc:return s*t/i.components*i.byteLength;case Ua:return s*t/i.components*i.byteLength;case ls:return s*t*2/i.components*i.byteLength;case Oa:return s*t*2/i.components*i.byteLength;case Gc:return s*t*3/i.components*i.byteLength;case ri:return s*t*4/i.components*i.byteLength;case za:return s*t*4/i.components*i.byteLength;case eo:case no:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case io:case so:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Va:case Ha:return Math.max(s,16)*Math.max(t,8)/4;case ka:case Ga:return Math.max(s,8)*Math.max(t,8)/2;case Wa:case qa:case Ya:case $a:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case Xa:case ro:case Ja:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Za:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case ja:return Math.floor((s+4)/5)*Math.floor((t+3)/4)*16;case Ka:return Math.floor((s+4)/5)*Math.floor((t+4)/5)*16;case Qa:return Math.floor((s+5)/6)*Math.floor((t+4)/5)*16;case tl:return Math.floor((s+5)/6)*Math.floor((t+5)/6)*16;case el:return Math.floor((s+7)/8)*Math.floor((t+4)/5)*16;case nl:return Math.floor((s+7)/8)*Math.floor((t+5)/6)*16;case il:return Math.floor((s+7)/8)*Math.floor((t+7)/8)*16;case sl:return Math.floor((s+9)/10)*Math.floor((t+4)/5)*16;case rl:return Math.floor((s+9)/10)*Math.floor((t+5)/6)*16;case ol:return Math.floor((s+9)/10)*Math.floor((t+7)/8)*16;case al:return Math.floor((s+9)/10)*Math.floor((t+9)/10)*16;case ll:return Math.floor((s+11)/12)*Math.floor((t+9)/10)*16;case cl:return Math.floor((s+11)/12)*Math.floor((t+11)/12)*16;case hl:case ul:case dl:return Math.ceil(s/4)*Math.ceil(t/4)*16;case fl:case pl:return Math.ceil(s/4)*Math.ceil(t/4)*8;case oo:case ml:return Math.ceil(s/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function Rp(s){switch(s){case In:case Uc:return{byteLength:1,components:1};case hr:case Oc:case si:return{byteLength:2,components:1};case Na:case Ba:return{byteLength:2,components:4};case ni:case Da:case ii:return{byteLength:4,components:1};case zc:case kc:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${s}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Qt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");function Rd(){let s=null,t=!1,e=null,n=null;function i(r,o){n=s.requestAnimationFrame(i),e(r,o)}return{start:function(){t!==!0&&e!==null&&s!==null&&(n=s.requestAnimationFrame(i),t=!0)},stop:function(){s!==null&&s.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){s=r}}}function Pp(s){let t=new WeakMap;function e(a,c){let l=a.array,h=a.usage,d=l.byteLength,u=s.createBuffer();s.bindBuffer(c,u),s.bufferData(c,l,h),a.onUploadCallback();let f;if(l instanceof Float32Array)f=s.FLOAT;else if(typeof Float16Array<"u"&&l instanceof Float16Array)f=s.HALF_FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?f=s.HALF_FLOAT:f=s.UNSIGNED_SHORT;else if(l instanceof Int16Array)f=s.SHORT;else if(l instanceof Uint32Array)f=s.UNSIGNED_INT;else if(l instanceof Int32Array)f=s.INT;else if(l instanceof Int8Array)f=s.BYTE;else if(l instanceof Uint8Array)f=s.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)f=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:u,type:f,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:d}}function n(a,c,l){let h=c.array,d=c.updateRanges;if(s.bindBuffer(l,a),d.length===0)s.bufferSubData(l,0,h);else{d.sort((f,g)=>f.start-g.start);let u=0;for(let f=1;f<d.length;f++){let g=d[u],_=d[f];_.start<=g.start+g.count+1?g.count=Math.max(g.count,_.start+_.count-g.start):(++u,d[u]=_)}d.length=u+1;for(let f=0,g=d.length;f<g;f++){let _=d[f];s.bufferSubData(l,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}c.clearUpdateRanges()}c.onUploadCallback()}function i(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let c=t.get(a);c&&(s.deleteBuffer(c.buffer),t.delete(a))}function o(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=t.get(a);(!h||h.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let l=t.get(a);if(l===void 0)t.set(a,e(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,a,c),l.version=a.version}}return{get:i,remove:r,update:o}}var Fp=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Lp=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Dp=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Np=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Bp=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Up=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Op=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,zp=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,kp=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,Vp=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Gp=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Hp=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Wp=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,qp=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Xp=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Yp=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,$p=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Jp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Zp=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,jp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Kp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Qp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,tm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,em=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,nm=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,im=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,sm=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,rm=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,om=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,am="gl_FragColor = linearToOutputTexel( gl_FragColor );",lm=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,cm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,hm=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,um=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,dm=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,fm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,pm=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,mm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,gm=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,xm=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,ym=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,_m=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,vm=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Mm=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,bm=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,Sm=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,wm=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Em=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Am=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Tm=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Cm=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Rm=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Im=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Pm=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Fm=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Lm=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,Dm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Nm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Bm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Um=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Om=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,zm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,km=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Vm=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Gm=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Hm=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Wm=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,qm=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Xm=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ym=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,$m=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Jm=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Zm=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,jm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Km=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Qm=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,t0=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,e0=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,n0=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,i0=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,s0=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,r0=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,o0=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,a0=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,l0=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,c0=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,h0=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,u0=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,d0=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,f0=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,p0=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,m0=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,g0=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,x0=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,y0=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,_0=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,v0=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,M0=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,b0=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,S0=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,w0=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,E0=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,A0=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,T0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,C0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,R0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,I0=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,P0=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,F0=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,L0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,D0=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,N0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,B0=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,U0=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,O0=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,z0=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,k0=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,V0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,G0=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,H0=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,W0=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,q0=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,X0=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Y0=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,$0=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,J0=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Z0=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,j0=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,K0=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Q0=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,tg=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,eg=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,ng=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ig=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,sg=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,rg=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,og=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ag=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,lg=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,cg=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,hg=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,ue={alphahash_fragment:Fp,alphahash_pars_fragment:Lp,alphamap_fragment:Dp,alphamap_pars_fragment:Np,alphatest_fragment:Bp,alphatest_pars_fragment:Up,aomap_fragment:Op,aomap_pars_fragment:zp,batching_pars_vertex:kp,batching_vertex:Vp,begin_vertex:Gp,beginnormal_vertex:Hp,bsdfs:Wp,iridescence_fragment:qp,bumpmap_pars_fragment:Xp,clipping_planes_fragment:Yp,clipping_planes_pars_fragment:$p,clipping_planes_pars_vertex:Jp,clipping_planes_vertex:Zp,color_fragment:jp,color_pars_fragment:Kp,color_pars_vertex:Qp,color_vertex:tm,common:em,defaultnormal_vertex:nm,displacementmap_pars_vertex:im,displacementmap_vertex:sm,emissivemap_fragment:rm,emissivemap_pars_fragment:om,colorspace_fragment:am,colorspace_pars_fragment:lm,envmap_fragment:cm,envmap_common_pars_fragment:hm,envmap_pars_fragment:um,envmap_pars_vertex:dm,envmap_physical_pars_fragment:Sm,envmap_vertex:fm,fog_vertex:pm,fog_pars_vertex:mm,fog_fragment:gm,fog_pars_fragment:xm,gradientmap_pars_fragment:ym,lightmap_pars_fragment:_m,lights_lambert_fragment:vm,lights_lambert_pars_fragment:Mm,lights_pars_begin:bm,lights_toon_fragment:wm,lights_toon_pars_fragment:Em,lights_phong_fragment:Am,lights_phong_pars_fragment:Tm,lights_physical_fragment:Cm,lights_physical_pars_fragment:Rm,lights_fragment_begin:Im,lights_fragment_maps:Pm,lights_fragment_end:Fm,lightprobes_pars_fragment:Lm,logdepthbuf_fragment:Dm,logdepthbuf_pars_fragment:Nm,logdepthbuf_pars_vertex:Bm,logdepthbuf_vertex:Um,map_fragment:Om,map_pars_fragment:zm,map_particle_fragment:km,map_particle_pars_fragment:Vm,metalnessmap_fragment:Gm,metalnessmap_pars_fragment:Hm,morphinstance_vertex:Wm,morphcolor_vertex:qm,morphnormal_vertex:Xm,morphtarget_pars_vertex:Ym,morphtarget_vertex:$m,normal_fragment_begin:Jm,normal_fragment_maps:Zm,normal_pars_fragment:jm,normal_pars_vertex:Km,normal_vertex:Qm,normalmap_pars_fragment:t0,clearcoat_normal_fragment_begin:e0,clearcoat_normal_fragment_maps:n0,clearcoat_pars_fragment:i0,iridescence_pars_fragment:s0,opaque_fragment:r0,packing:o0,premultiplied_alpha_fragment:a0,project_vertex:l0,dithering_fragment:c0,dithering_pars_fragment:h0,roughnessmap_fragment:u0,roughnessmap_pars_fragment:d0,shadowmap_pars_fragment:f0,shadowmap_pars_vertex:p0,shadowmap_vertex:m0,shadowmask_pars_fragment:g0,skinbase_vertex:x0,skinning_pars_vertex:y0,skinning_vertex:_0,skinnormal_vertex:v0,specularmap_fragment:M0,specularmap_pars_fragment:b0,tonemapping_fragment:S0,tonemapping_pars_fragment:w0,transmission_fragment:E0,transmission_pars_fragment:A0,uv_pars_fragment:T0,uv_pars_vertex:C0,uv_vertex:R0,worldpos_vertex:I0,background_vert:P0,background_frag:F0,backgroundCube_vert:L0,backgroundCube_frag:D0,cube_vert:N0,cube_frag:B0,depth_vert:U0,depth_frag:O0,distance_vert:z0,distance_frag:k0,equirect_vert:V0,equirect_frag:G0,linedashed_vert:H0,linedashed_frag:W0,meshbasic_vert:q0,meshbasic_frag:X0,meshlambert_vert:Y0,meshlambert_frag:$0,meshmatcap_vert:J0,meshmatcap_frag:Z0,meshnormal_vert:j0,meshnormal_frag:K0,meshphong_vert:Q0,meshphong_frag:tg,meshphysical_vert:eg,meshphysical_frag:ng,meshtoon_vert:ig,meshtoon_frag:sg,points_vert:rg,points_frag:og,shadow_vert:ag,shadow_frag:lg,sprite_vert:cg,sprite_frag:hg},Lt={common:{diffuse:{value:new Zt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new se},alphaMap:{value:null},alphaMapTransform:{value:new se},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new se}},envmap:{envMap:{value:null},envMapRotation:{value:new se},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new se}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new se}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new se},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new se},normalScale:{value:new he(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new se},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new se}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new se}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new se}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Zt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Zt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new se},alphaTest:{value:0},uvTransform:{value:new se}},sprite:{diffuse:{value:new Zt(16777215)},opacity:{value:1},center:{value:new he(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new se},alphaMap:{value:null},alphaMapTransform:{value:new se},alphaTest:{value:0}}},yi={basic:{uniforms:xn([Lt.common,Lt.specularmap,Lt.envmap,Lt.aomap,Lt.lightmap,Lt.fog]),vertexShader:ue.meshbasic_vert,fragmentShader:ue.meshbasic_frag},lambert:{uniforms:xn([Lt.common,Lt.specularmap,Lt.envmap,Lt.aomap,Lt.lightmap,Lt.emissivemap,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,Lt.fog,Lt.lights,{emissive:{value:new Zt(0)},envMapIntensity:{value:1}}]),vertexShader:ue.meshlambert_vert,fragmentShader:ue.meshlambert_frag},phong:{uniforms:xn([Lt.common,Lt.specularmap,Lt.envmap,Lt.aomap,Lt.lightmap,Lt.emissivemap,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,Lt.fog,Lt.lights,{emissive:{value:new Zt(0)},specular:{value:new Zt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:ue.meshphong_vert,fragmentShader:ue.meshphong_frag},standard:{uniforms:xn([Lt.common,Lt.envmap,Lt.aomap,Lt.lightmap,Lt.emissivemap,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,Lt.roughnessmap,Lt.metalnessmap,Lt.fog,Lt.lights,{emissive:{value:new Zt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ue.meshphysical_vert,fragmentShader:ue.meshphysical_frag},toon:{uniforms:xn([Lt.common,Lt.aomap,Lt.lightmap,Lt.emissivemap,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,Lt.gradientmap,Lt.fog,Lt.lights,{emissive:{value:new Zt(0)}}]),vertexShader:ue.meshtoon_vert,fragmentShader:ue.meshtoon_frag},matcap:{uniforms:xn([Lt.common,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,Lt.fog,{matcap:{value:null}}]),vertexShader:ue.meshmatcap_vert,fragmentShader:ue.meshmatcap_frag},points:{uniforms:xn([Lt.points,Lt.fog]),vertexShader:ue.points_vert,fragmentShader:ue.points_frag},dashed:{uniforms:xn([Lt.common,Lt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ue.linedashed_vert,fragmentShader:ue.linedashed_frag},depth:{uniforms:xn([Lt.common,Lt.displacementmap]),vertexShader:ue.depth_vert,fragmentShader:ue.depth_frag},normal:{uniforms:xn([Lt.common,Lt.bumpmap,Lt.normalmap,Lt.displacementmap,{opacity:{value:1}}]),vertexShader:ue.meshnormal_vert,fragmentShader:ue.meshnormal_frag},sprite:{uniforms:xn([Lt.sprite,Lt.fog]),vertexShader:ue.sprite_vert,fragmentShader:ue.sprite_frag},background:{uniforms:{uvTransform:{value:new se},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ue.background_vert,fragmentShader:ue.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new se}},vertexShader:ue.backgroundCube_vert,fragmentShader:ue.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ue.cube_vert,fragmentShader:ue.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ue.equirect_vert,fragmentShader:ue.equirect_frag},distance:{uniforms:xn([Lt.common,Lt.displacementmap,{referencePosition:{value:new X},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ue.distance_vert,fragmentShader:ue.distance_frag},shadow:{uniforms:xn([Lt.lights,Lt.fog,{color:{value:new Zt(0)},opacity:{value:1}}]),vertexShader:ue.shadow_vert,fragmentShader:ue.shadow_frag}};yi.physical={uniforms:xn([yi.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new se},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new se},clearcoatNormalScale:{value:new he(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new se},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new se},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new se},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new se},sheen:{value:0},sheenColor:{value:new Zt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new se},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new se},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new se},transmissionSamplerSize:{value:new he},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new se},attenuationDistance:{value:0},attenuationColor:{value:new Zt(0)},specularColor:{value:new Zt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new se},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new se},anisotropyVector:{value:new he},anisotropyMap:{value:null},anisotropyMapTransform:{value:new se}}]),vertexShader:ue.meshphysical_vert,fragmentShader:ue.meshphysical_frag};var xl={r:0,b:0,g:0},ug=new Re,Id=new se;Id.set(-1,0,0,0,1,0,0,0,1);function dg(s,t,e,n,i,r){let o=new Zt(0),a=i===!0?0:1,c,l,h=null,d=0,u=null;function f(x){let w=x.isScene===!0?x.background:null;if(w&&w.isTexture){let v=x.backgroundBlurriness>0;w=t.get(w,v)}return w}function g(x){let w=!1,v=f(x);v===null?p(o,a):v&&v.isColor&&(p(v,1),w=!0);let b=s.xr.getEnvironmentBlendMode();b==="additive"?e.buffers.color.setClear(0,0,0,1,r):b==="alpha-blend"&&e.buffers.color.setClear(0,0,0,0,r),(s.autoClear||w)&&(e.buffers.depth.setTest(!0),e.buffers.depth.setMask(!0),e.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function _(x,w){let v=f(w);v&&v.isCubeTexture?(l===void 0&&(l=new Ze(new ei(1,1,1),new pi({name:"BackgroundCubeMaterial",uniforms:Ts(yi.backgroundCube.uniforms),vertexShader:yi.backgroundCube.vertexShader,fragmentShader:yi.backgroundCube.fragmentShader,side:ln,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),l.geometry.deleteAttribute("uv"),l.onBeforeRender=function(b,M,y){this.matrixWorld.copyPosition(y.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(l)),l.material.uniforms.envMap.value=v,l.material.uniforms.backgroundBlurriness.value=w.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(ug.makeRotationFromEuler(w.backgroundRotation)).transpose(),v.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(Id),l.material.toneMapped=pe.getTransfer(v.colorSpace)!==we,(h!==v||d!==v.version||u!==s.toneMapping)&&(l.material.needsUpdate=!0,h=v,d=v.version,u=s.toneMapping),l.layers.enableAll(),x.unshift(l,l.geometry,l.material,0,0,null)):v&&v.isTexture&&(c===void 0&&(c=new Ze(new Bi(2,2),new pi({name:"BackgroundMaterial",uniforms:Ts(yi.background.uniforms),vertexShader:yi.background.vertexShader,fragmentShader:yi.background.fragmentShader,side:as,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(c)),c.material.uniforms.t2D.value=v,c.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,c.material.toneMapped=pe.getTransfer(v.colorSpace)!==we,v.matrixAutoUpdate===!0&&v.updateMatrix(),c.material.uniforms.uvTransform.value.copy(v.matrix),(h!==v||d!==v.version||u!==s.toneMapping)&&(c.material.needsUpdate=!0,h=v,d=v.version,u=s.toneMapping),c.layers.enableAll(),x.unshift(c,c.geometry,c.material,0,0,null))}function p(x,w){x.getRGB(xl,Zc(s)),e.buffers.color.setClear(xl.r,xl.g,xl.b,w,r)}function m(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(x,w=1){o.set(x),a=w,p(o,a)},getClearAlpha:function(){return a},setClearAlpha:function(x){a=x,p(o,a)},render:g,addToRenderList:_,dispose:m}}function fg(s,t){let e=s.getParameter(s.MAX_VERTEX_ATTRIBS),n={},i=u(null),r=i,o=!1;function a(F,U,L,C,B){let O=!1,G=d(F,C,L,U);r!==G&&(r=G,l(r.object)),O=f(F,C,L,B),O&&g(F,C,L,B),B!==null&&t.update(B,s.ELEMENT_ARRAY_BUFFER),(O||o)&&(o=!1,v(F,U,L,C),B!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,t.get(B).buffer))}function c(){return s.createVertexArray()}function l(F){return s.bindVertexArray(F)}function h(F){return s.deleteVertexArray(F)}function d(F,U,L,C){let B=C.wireframe===!0,O=n[U.id];O===void 0&&(O={},n[U.id]=O);let G=F.isInstancedMesh===!0?F.id:0,Y=O[G];Y===void 0&&(Y={},O[G]=Y);let W=Y[L.id];W===void 0&&(W={},Y[L.id]=W);let Z=W[B];return Z===void 0&&(Z=u(c()),W[B]=Z),Z}function u(F){let U=[],L=[],C=[];for(let B=0;B<e;B++)U[B]=0,L[B]=0,C[B]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:U,enabledAttributes:L,attributeDivisors:C,object:F,attributes:{},index:null}}function f(F,U,L,C){let B=r.attributes,O=U.attributes,G=0,Y=L.getAttributes();for(let W in Y)if(Y[W].location>=0){let et=B[W],K=O[W];if(K===void 0&&(W==="instanceMatrix"&&F.instanceMatrix&&(K=F.instanceMatrix),W==="instanceColor"&&F.instanceColor&&(K=F.instanceColor)),et===void 0||et.attribute!==K||K&&et.data!==K.data)return!0;G++}return r.attributesNum!==G||r.index!==C}function g(F,U,L,C){let B={},O=U.attributes,G=0,Y=L.getAttributes();for(let W in Y)if(Y[W].location>=0){let et=O[W];et===void 0&&(W==="instanceMatrix"&&F.instanceMatrix&&(et=F.instanceMatrix),W==="instanceColor"&&F.instanceColor&&(et=F.instanceColor));let K={};K.attribute=et,et&&et.data&&(K.data=et.data),B[W]=K,G++}r.attributes=B,r.attributesNum=G,r.index=C}function _(){let F=r.newAttributes;for(let U=0,L=F.length;U<L;U++)F[U]=0}function p(F){m(F,0)}function m(F,U){let L=r.newAttributes,C=r.enabledAttributes,B=r.attributeDivisors;L[F]=1,C[F]===0&&(s.enableVertexAttribArray(F),C[F]=1),B[F]!==U&&(s.vertexAttribDivisor(F,U),B[F]=U)}function x(){let F=r.newAttributes,U=r.enabledAttributes;for(let L=0,C=U.length;L<C;L++)U[L]!==F[L]&&(s.disableVertexAttribArray(L),U[L]=0)}function w(F,U,L,C,B,O,G){G===!0?s.vertexAttribIPointer(F,U,L,B,O):s.vertexAttribPointer(F,U,L,C,B,O)}function v(F,U,L,C){_();let B=C.attributes,O=L.getAttributes(),G=U.defaultAttributeValues;for(let Y in O){let W=O[Y];if(W.location>=0){let Z=B[Y];if(Z===void 0&&(Y==="instanceMatrix"&&F.instanceMatrix&&(Z=F.instanceMatrix),Y==="instanceColor"&&F.instanceColor&&(Z=F.instanceColor)),Z!==void 0){let et=Z.normalized,K=Z.itemSize,xt=t.get(Z);if(xt===void 0)continue;let tt=xt.buffer,dt=xt.type,Rt=xt.bytesPerElement,Nt=dt===s.INT||dt===s.UNSIGNED_INT||Z.gpuType===Da;if(Z.isInterleavedBufferAttribute){let Tt=Z.data,Ct=Tt.isInterleavedBuffer===!0?Tt.stride:Tt.itemSize,Xt=Z.offset;if(Tt.isInstancedInterleavedBuffer||Tt.isInstancedBufferAttribute){for(let Yt=0;Yt<W.locationSize;Yt++)m(W.location+Yt,Tt.meshPerAttribute);F.isInstancedMesh!==!0&&C._maxInstanceCount===void 0&&(C._maxInstanceCount=Tt.meshPerAttribute*Tt.count)}else for(let Yt=0;Yt<W.locationSize;Yt++)p(W.location+Yt);s.bindBuffer(s.ARRAY_BUFFER,tt);for(let Yt=0;Yt<W.locationSize;Yt++)w(W.location+Yt,K/W.locationSize,dt,et,Ct*Rt,(Xt+K/W.locationSize*Yt)*Rt,Nt)}else{if(Z.isInstancedBufferAttribute){for(let Tt=0;Tt<W.locationSize;Tt++)m(W.location+Tt,Z.meshPerAttribute);F.isInstancedMesh!==!0&&C._maxInstanceCount===void 0&&(C._maxInstanceCount=Z.meshPerAttribute*Z.count)}else for(let Tt=0;Tt<W.locationSize;Tt++)p(W.location+Tt);s.bindBuffer(s.ARRAY_BUFFER,tt);for(let Tt=0;Tt<W.locationSize;Tt++)w(W.location+Tt,K/W.locationSize,dt,et,K*Rt,K/W.locationSize*Tt*Rt,Nt)}}else if(G!==void 0){let et=G[Y];if(et!==void 0)switch(et.length){case 2:s.vertexAttrib2fv(W.location,et);break;case 3:s.vertexAttrib3fv(W.location,et);break;case 4:s.vertexAttrib4fv(W.location,et);break;default:s.vertexAttrib1fv(W.location,et)}}}}x()}function b(){k();for(let F in n){let U=n[F];for(let L in U){let C=U[L];for(let B in C){let O=C[B];for(let G in O)h(O[G].object),delete O[G];delete C[B]}}delete n[F]}}function M(F){if(n[F.id]===void 0)return;let U=n[F.id];for(let L in U){let C=U[L];for(let B in C){let O=C[B];for(let G in O)h(O[G].object),delete O[G];delete C[B]}}delete n[F.id]}function y(F){for(let U in n){let L=n[U];for(let C in L){let B=L[C];if(B[F.id]===void 0)continue;let O=B[F.id];for(let G in O)h(O[G].object),delete O[G];delete B[F.id]}}}function A(F){for(let U in n){let L=n[U],C=F.isInstancedMesh===!0?F.id:0,B=L[C];if(B!==void 0){for(let O in B){let G=B[O];for(let Y in G)h(G[Y].object),delete G[Y];delete B[O]}delete L[C],Object.keys(L).length===0&&delete n[U]}}}function k(){N(),o=!0,r!==i&&(r=i,l(r.object))}function N(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:a,reset:k,resetDefaultState:N,dispose:b,releaseStatesOfGeometry:M,releaseStatesOfObject:A,releaseStatesOfProgram:y,initAttributes:_,enableAttribute:p,disableUnusedAttributes:x}}function pg(s,t,e){let n;function i(c){n=c}function r(c,l){s.drawArrays(n,c,l),e.update(l,n,1)}function o(c,l,h){h!==0&&(s.drawArraysInstanced(n,c,l,h),e.update(l,n,h))}function a(c,l,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,l,0,h);let u=0;for(let f=0;f<h;f++)u+=l[f];e.update(u,n,1)}this.setMode=i,this.render=r,this.renderInstances=o,this.renderMultiDraw=a}function mg(s,t,e,n){let i;function r(){if(i!==void 0)return i;if(t.has("EXT_texture_filter_anisotropic")===!0){let y=t.get("EXT_texture_filter_anisotropic");i=s.getParameter(y.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(y){return!(y!==ri&&n.convert(y)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(y){let A=y===si&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(y!==In&&y!==ii&&!A&&n.convert(y)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE))}function c(y){if(y==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";y="mediump"}return y==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=e.precision!==void 0?e.precision:"highp",h=c(l);h!==l&&(Qt("WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let d=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),u=e.logarithmicDepthBuffer===!0&&d===!1;e.reversedDepthBuffer===!0&&d===!1&&Qt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),e.logarithmicDepthBuffer===!0&&d===!0&&Qt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let f=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),g=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=s.getParameter(s.MAX_TEXTURE_SIZE),p=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),m=s.getParameter(s.MAX_VERTEX_ATTRIBS),x=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),w=s.getParameter(s.MAX_VARYING_VECTORS),v=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),b=s.getParameter(s.MAX_SAMPLES),M=s.getParameter(s.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:u,reversedDepthBuffer:d,maxTextures:f,maxVertexTextures:g,maxTextureSize:_,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:x,maxVaryings:w,maxFragmentUniforms:v,maxSamples:b,samples:M}}function gg(s){let t=this,e=null,n=0,i=!1,r=!1,o=new Rn,a=new se,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(d,u){let f=d.length!==0||u||n!==0||i;return i=u,n=d.length,f},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,u){e=h(d,u,0)},this.setState=function(d,u,f){let g=d.clippingPlanes,_=d.clipIntersection,p=d.clipShadows,m=s.get(d);if(!i||g===null||g.length===0||r&&!p)r?h(null):l();else{let x=r?0:n,w=x*4,v=m.clippingState||null;c.value=v,v=h(g,u,w,f);for(let b=0;b!==w;++b)v[b]=e[b];m.clippingState=v,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=x}};function l(){c.value!==e&&(c.value=e,c.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(d,u,f,g){let _=d!==null?d.length:0,p=null;if(_!==0){if(p=c.value,g!==!0||p===null){let m=f+_*4,x=u.matrixWorldInverse;a.getNormalMatrix(x),(p===null||p.length<m)&&(p=new Float32Array(m));for(let w=0,v=f;w!==_;++w,v+=4)o.copy(d[w]).applyMatrix4(x,a),o.normal.toArray(p,v),p[v+3]=o.constant}c.value=p,c.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,p}}var ho=class extends Bn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},i=[n,n,n,n,n,n];this.texture=new Vr(i),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},i=new ei(5,5,5),r=new pi({name:"CubemapFromEquirect",uniforms:Ts(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:ln,blending:Ss});r.uniforms.tEquirect.value=e;let o=new Ze(i,r),a=e.minFilter;return e.minFilter===Ui&&(e.minFilter=bn),new or(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e=!0,n=!0,i=!0){let r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,n,i);t.setRenderTarget(r)}},ld=256,xg=3,yg=20,Pd=256,Fd=16,_g=3,vg=new X,Mg=new Zt,dr=class s{constructor(t){this._renderer=t,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new or(1,10,null),this._boxMesh=new Ze(new ei(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(t,e=0,n=.1,i=100,r={}){let{size:o=256,position:a=vg}=r,c=this._renderer;this._setSize(o);let l=this._allocateTarget(),h=this._getSourceTarget(!0);e>0&&(h.texture.mipmapsAutoUpdate=!1);let d=c.autoClear,u=c.autoClearColor,f=c.autoClearDepth,g=c.autoClearStencil,_=t.background;c.autoClear=!0,c.autoClearColor=!0,c.autoClearDepth=!0,c.autoClearStencil=!0,_===null&&(t.background=c.getClearColor(Mg));let p=new or(n,i,h);return p.position.copy(a),p.update(c,t),c.autoClear=d,c.autoClearColor=u,c.autoClearDepth=f,c.autoClearStencil=g,t.background=_,e>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(l,e)),this._applyPMREM(l),l}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=ud(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=hd(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(t,e){return e>0?1-Math.sqrt(1-t/e):0}_setSize(t){this._cubeSize=Math.max(ld,id(t))}_fromTexture(t,e){t.mapping===Es||t.mapping===cr?this._setSize(t.image.length===0?ld:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4);let n=e||this._allocateTarget();return this._textureToCubemap(t),this._applyPMREM(n),n}_allocateTarget(){let t=this._cubeSize,e=cd(t,!1,!1),n=Math.log2(t)-xg;for(let i=0;i<=n;i++)e.texture.mipmaps.push({width:t>>i,height:t>>i});return e.texture.name="PMREM",e.texture.isPMREMTexture=!0,e}_getSourceTarget(t=!1){let e=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==e||t&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=cd(e,!0,t)),this._sourceTarget}_compileMaterial(t){this._boxMesh.material=t,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(t,e,n){let i=this._boxMesh,r=this._cubeCamera;i.material=n,r.renderTarget=t,r.activeMipmapLevel=e;let o=t.width>>e;t.viewport.set(0,0,o,o),r.update(this._renderer,i),t.viewport.set(0,0,t.width,t.height)}_textureToCubemap(t){let e;t.mapping===Es||t.mapping===cr?(this._cubemapMaterial===null&&(this._cubemapMaterial=ud()),e=this._cubemapMaterial,e.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=hd()),e=this._equirectMaterial),e.uniforms.envMap.value=t,this._renderCube(this._getSourceTarget(),0,e)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=bg(),this._integrationMaterial=Sg());let e=this._cubeSize,n=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(e/Fd);for(let o=0;o<=n;o++){let a=s.lodToRoughness(o,n);if(o>n-_g)r.roughness.value=a,this._renderCube(t,o,this._integrationMaterial);else{let c=a>0?Math.log2(e)+.5*Math.log2(6/(Pd*Math.pow(a,4)))+.5:0;i.roughness.value=a,i.lodBias.value=c,this._renderCube(t,o,this._ggxMaterial)}}}_blur(t,e){this._blurMaterial===null&&(this._blurMaterial=wg());let n=this._blurMaterial,i=n.uniforms,r=this._sourceTarget;i.sigma.value=Math.min(e,Math.PI)/Math.SQRT2,i.envMap.value=r.texture,this._renderCube(t,0,n),i.envMap.value=t.texture,this._renderCube(r,0,n)}};function cd(s,t,e){return new ho(s,{minFilter:Ui,generateMipmaps:t,type:si,colorSpace:Dr,depthBuffer:e})}function uo(s,t,e){return new pi({name:s,uniforms:t,vertexShader:ue.cube_vert,fragmentShader:e,side:ln,blending:Ss,depthTest:!1,depthWrite:!1})}function bg(){return uo("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Pd}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Sg(){return uo("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Fd}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function wg(){return uo("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${yg}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function hd(){return uo("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function ud(){return uo("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Eg(s){let t=new WeakMap,e=new WeakMap,n=null;function i(u,f=!1){return u==null?null:f?o(u):r(u)}function r(u){if(u&&u.isTexture){let f=u.mapping;if(f===Pa||f===Fa)if(t.has(u)){let g=t.get(u).texture;return a(g,u.mapping)}else{let g=u.image;if(g&&g.height>0){let _=new ho(g.height);return _.fromEquirectangularTexture(s,u),t.set(u,_),u.addEventListener("dispose",l),a(_.texture,u.mapping)}else return null}}return u}function o(u){if(u&&u.isTexture&&u.isPMREMTexture!==!0){let f=u.mapping,g=f===Pa||f===Fa,_=f===Es||f===cr;if(g||_){let p=e.get(u),m=p!==void 0?p.texture.pmremVersion:0;if(u.isRenderTargetTexture&&u.pmremVersion!==m)return n===null&&(n=new dr(s)),p=g?n.fromEquirectangular(u,p):n.fromCubemap(u,p),p.texture.pmremVersion=u.pmremVersion,e.set(u,p),p.texture;if(p!==void 0)return p.texture;{let x=u.image;return g&&x&&x.height>0||_&&x&&c(x)?(n===null&&(n=new dr(s)),p=g?n.fromEquirectangular(u):n.fromCubemap(u),p.texture.pmremVersion=u.pmremVersion,e.set(u,p),u.addEventListener("dispose",h),p.texture):null}}}return u}function a(u,f){return f===Pa?u.mapping=Es:f===Fa&&(u.mapping=cr),u}function c(u){let f=0,g=6;for(let _=0;_<g;_++)u[_]!==void 0&&f++;return f===g}function l(u){let f=u.target;f.removeEventListener("dispose",l);let g=t.get(f);g!==void 0&&(t.delete(f),g.dispose())}function h(u){let f=u.target;f.removeEventListener("dispose",h);let g=e.get(f);g!==void 0&&(e.delete(f),g.dispose())}function d(){t=new WeakMap,e=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:d}}function Ag(s){let t={};function e(n){if(t[n]!==void 0)return t[n];let i=s.getExtension(n);return t[n]=i,i}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let i=e(n);return i===null&&Fr("WebGLRenderer: "+n+" extension not supported."),i}}}function Tg(s,t,e,n){let i={},r=new WeakMap,o=new FinalizationRegistry(g=>delete i[g]);function a(g){c(g.target)}function c(g){g.index!==null&&t.remove(g.index);for(let p in g.attributes)t.remove(g.attributes[p]);g.removeEventListener("dispose",a),delete i[g.id],o.unregister(g);let _=r.get(g);_&&(t.remove(_),r.delete(g)),n.releaseStatesOfGeometry(g),g.isInstancedBufferGeometry===!0&&delete g._maxInstanceCount,e.memory.geometries--}function l(g,_){return i[_.id]!==void 0||(_.addEventListener("dispose",a),i[_.id]=new WeakRef(_),o.register(_,_.id,_),e.memory.geometries++),_}function h(g){let _=g.attributes;for(let p in _)t.update(_[p],s.ARRAY_BUFFER)}function d(g){let _=g.index,p=g.attributes.position,m=0;if(p===void 0)return;let x=_!==null?_.array.length:p.array.length/3-1,w=p.count>=65535?zr:Or,v=new w(Math.ceil(x/3)*6,1),b=v.array;if(_!==null){let y=_.array;m=_.version;for(let A=0,k=0;A<x;A+=3){let N=y[A+0],F=y[A+1],U=y[A+2];b[k++]=N,b[k++]=F,b[k++]=F,b[k++]=U,b[k++]=U,b[k++]=N}}else{m=p.version;for(let y=0,A=0;y<x;y+=3){let k=y+0,N=y+1,F=y+2;b[A++]=k,b[A++]=N,b[A++]=N,b[A++]=F,b[A++]=F,b[A++]=k}}v.version=m;let M=r.get(g);M&&t.remove(M),r.set(g,v)}function u(g){let _=r.get(g);if(_){let p=g.index;p!==null&&_.version<p.version&&d(g)}else d(g);return r.get(g)}function f(){for(let g in i){let _=i[g].deref();_!==void 0&&c(_)}}return{get:l,update:h,getWireframeAttribute:u,dispose:f}}function Cg(s,t,e){let n;function i(d){n=d}let r,o;function a(d){r=d.type,o=d.bytesPerElement}function c(d,u){s.drawElements(n,u,r,d*o),e.update(u,n,1)}function l(d,u,f){f!==0&&(s.drawElementsInstanced(n,u,r,d*o,f),e.update(u,n,f))}function h(d,u,f){if(f===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,u,0,r,d,0,f);let _=0;for(let p=0;p<f;p++)_+=u[p];e.update(_,n,1)}this.setMode=i,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=h}function Rg(s){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(e.calls++,o){case s.TRIANGLES:e.triangles+=a*(r/3);break;case s.LINES:e.lines+=a*(r/2);break;case s.LINE_STRIP:e.lines+=a*(r-1);break;case s.LINE_LOOP:e.lines+=a*r;break;case s.POINTS:e.points+=a*r;break;default:ee("WebGLInfo: Unknown draw mode:",o);break}}function i(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:i,update:n}}function Ig(s,t,e){let n=new WeakMap,i=new Ue;function r(o,a,c){let l=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,d=h!==void 0?h.length:0,u=n.get(a);if(u===void 0||u.count!==d){let k=function(){y.dispose(),n.delete(a),a.removeEventListener("dispose",k)};u!==void 0&&u.texture.dispose();let f=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,_=a.morphAttributes.color!==void 0,p=a.morphAttributes.position||[],m=a.morphAttributes.normal||[],x=a.morphAttributes.color||[],w=0;f===!0&&(w=1),g===!0&&(w=2),_===!0&&(w=3);let v=a.attributes.position.count*w,b=1;v>t.maxTextureSize&&(b=Math.ceil(v/t.maxTextureSize),v=t.maxTextureSize);let M=new Float32Array(v*b*4*d),y=new Ur(M,v,b,d);y.type=ii,y.needsUpdate=!0;let A=w*4;for(let N=0;N<d;N++){let F=p[N],U=m[N],L=x[N],C=v*b*4*N;for(let B=0;B<F.count;B++){let O=B*A;f===!0&&(i.fromBufferAttribute(F,B),M[C+O+0]=i.x,M[C+O+1]=i.y,M[C+O+2]=i.z,M[C+O+3]=0),g===!0&&(i.fromBufferAttribute(U,B),M[C+O+4]=i.x,M[C+O+5]=i.y,M[C+O+6]=i.z,M[C+O+7]=0),_===!0&&(i.fromBufferAttribute(L,B),M[C+O+8]=i.x,M[C+O+9]=i.y,M[C+O+10]=i.z,M[C+O+11]=L.itemSize===4?i.w:1)}}u={count:d,texture:y,size:new he(v,b)},n.set(a,u),a.addEventListener("dispose",k)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)c.getUniforms().setValue(s,"morphTexture",o.morphTexture,e);else{let f=0;for(let _=0;_<l.length;_++)f+=l[_];let g=a.morphTargetsRelative?1:1-f;c.getUniforms().setValue(s,"morphTargetBaseInfluence",g),c.getUniforms().setValue(s,"morphTargetInfluences",l)}c.getUniforms().setValue(s,"morphTargetsTexture",u.texture,e),c.getUniforms().setValue(s,"morphTargetsTextureSize",u.size)}return{update:r}}function Pg(s,t,e,n,i){let r=new WeakMap;function o(l){let h=i.render.frame,d=l.geometry,u=t.get(l,d);if(r.get(u)!==h&&(t.update(u),r.set(u,h)),l.isInstancedMesh&&(l.hasEventListener("dispose",c)===!1&&l.addEventListener("dispose",c),r.get(l)!==h&&(e.update(l.instanceMatrix,s.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,s.ARRAY_BUFFER),r.set(l,h))),l.isSkinnedMesh){let f=l.skeleton;r.get(f)!==h&&(f.update(),r.set(f,h))}return u}function a(){r=new WeakMap}function c(l){let h=l.target;h.removeEventListener("dispose",c),n.releaseStatesOfObject(h),e.remove(h.instanceMatrix),h.instanceColor!==null&&e.remove(h.instanceColor)}return{update:o,dispose:a}}var Fg={[Ic]:"LINEAR_TONE_MAPPING",[Pc]:"REINHARD_TONE_MAPPING",[Fc]:"CINEON_TONE_MAPPING",[Qr]:"ACES_FILMIC_TONE_MAPPING",[Dc]:"AGX_TONE_MAPPING",[Nc]:"NEUTRAL_TONE_MAPPING",[Lc]:"CUSTOM_TONE_MAPPING"};function Lg(s,t,e,n,i,r){let o=new Bn(t,e,{type:s,depthBuffer:i,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),a=null,c=null,l=null,h=new Li;h.setAttribute("position",new cn([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new cn([0,2,0,0,2,0],2));let d=new ma({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),u=new Ze(h,d),f=new jr(-1,1,1,-1,0,1),g=null,_=null,p=!1,m,x=null,w=[],v=!1;this.setSize=function(b,M){o.setSize(b,M),a!==null&&a.setSize(b,M),c!==null&&c.setSize(b,M);for(let y=0;y<w.length;y++){let A=w[y];A.setSize&&A.setSize(b,M)}},this.setEffects=function(b){w=b,v=w.length>0&&w[0].isRenderPass===!0;let M=o.width,y=o.height;w.length>0&&a===null&&(a=new Bn(M,y,{type:si,depthBuffer:!1,stencilBuffer:!1}),c=new Bn(M,y,{type:si,depthBuffer:!1,stencilBuffer:!1}));let A=i===!0&&w.some(k=>k.needsDepthTexture===!0);A!==(o.depthTexture!==null)&&(A===!0&&l===null&&(l=new Ni(M,y),r===!0&&(l.format=Oi,l.type=As)),o.dispose(),o.depthTexture=A?l:null,o.resolveDepthBuffer=A,o.storeMultisampledDepthBuffer=A);for(let k=0;k<w.length;k++){let N=w[k];N.setSize&&N.setSize(M,y),A&&N.needsDepthTexture===!0&&N.setDepthTexture&&N.setDepthTexture(l)}},this.begin=function(b,M){if(p||b.toneMapping===gi&&w.length===0)return!1;if(x=M,M!==null){let y=M.width,A=M.height;(o.width!==y||o.height!==A)&&this.setSize(y,A)}return v===!1&&b.setRenderTarget(o),m=b.toneMapping,b.toneMapping=gi,!0},this.hasRenderPass=function(){return v},this.end=function(b,M){b.toneMapping=m,p=!0;let y=o,A=a;for(let k=0;k<w.length;k++){let N=w[k];N.enabled!==!1&&(N.render(b,A,y,M),N.needsSwap!==!1&&(y=A,A=A===a?c:a))}if(g!==b.outputColorSpace||_!==b.toneMapping){g=b.outputColorSpace,_=b.toneMapping,d.defines={},pe.getTransfer(g)===we&&(d.defines.SRGB_TRANSFER="");let k=Fg[_];k&&(d.defines[k]=""),d.needsUpdate=!0}d.uniforms.tDiffuse.value=y.texture,b.setRenderTarget(x),b.render(u,f),x=null,p=!1},this.isCompositing=function(){return p},this.dispose=function(){o.dispose(),a!==null&&a.dispose(),c!==null&&c.dispose(),h.dispose(),d.dispose()}}var Ld=new Sn,Dd=new Ni(1,1),Nd=new Gr(1),Bd=new Ur,Ud=new da,Od=new Vr,dd=[],fd=[],pd=new Float32Array(16),md=new Float32Array(9),gd=new Float32Array(4);function fr(s,t,e){let n=s[0];if(n<=0||n>0)return s;let i=t*e,r=dd[i];if(r===void 0&&(r=new Float32Array(i),dd[i]=r),t!==0){n.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,s[o].toArray(r,a)}return r}function tn(s,t){if(s.length!==t.length)return!1;for(let e=0,n=s.length;e<n;e++)if(s[e]!==t[e])return!1;return!0}function en(s,t){for(let e=0,n=t.length;e<n;e++)s[e]=t[e]}function vl(s,t){let e=fd[t];e===void 0&&(e=new Int32Array(t),fd[t]=e);for(let n=0;n!==t;++n)e[n]=s.allocateTextureUnit();return e}function Dg(s,t){let e=this.cache;e[0]!==t&&(s.uniform1f(this.addr,t),e[0]=t)}function Ng(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(tn(e,t))return;s.uniform2fv(this.addr,t),en(e,t)}}function Bg(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(s.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(tn(e,t))return;s.uniform3fv(this.addr,t),en(e,t)}}function Ug(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(tn(e,t))return;s.uniform4fv(this.addr,t),en(e,t)}}function Og(s,t){let e=this.cache,n=t.elements;if(n===void 0){if(tn(e,t))return;s.uniformMatrix2fv(this.addr,!1,t),en(e,t)}else{if(tn(e,n))return;gd.set(n),s.uniformMatrix2fv(this.addr,!1,gd),en(e,n)}}function zg(s,t){let e=this.cache,n=t.elements;if(n===void 0){if(tn(e,t))return;s.uniformMatrix3fv(this.addr,!1,t),en(e,t)}else{if(tn(e,n))return;md.set(n),s.uniformMatrix3fv(this.addr,!1,md),en(e,n)}}function kg(s,t){let e=this.cache,n=t.elements;if(n===void 0){if(tn(e,t))return;s.uniformMatrix4fv(this.addr,!1,t),en(e,t)}else{if(tn(e,n))return;pd.set(n),s.uniformMatrix4fv(this.addr,!1,pd),en(e,n)}}function Vg(s,t){let e=this.cache;e[0]!==t&&(s.uniform1i(this.addr,t),e[0]=t)}function Gg(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(tn(e,t))return;s.uniform2iv(this.addr,t),en(e,t)}}function Hg(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(tn(e,t))return;s.uniform3iv(this.addr,t),en(e,t)}}function Wg(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(tn(e,t))return;s.uniform4iv(this.addr,t),en(e,t)}}function qg(s,t){let e=this.cache;e[0]!==t&&(s.uniform1ui(this.addr,t),e[0]=t)}function Xg(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(tn(e,t))return;s.uniform2uiv(this.addr,t),en(e,t)}}function Yg(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(tn(e,t))return;s.uniform3uiv(this.addr,t),en(e,t)}}function $g(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(tn(e,t))return;s.uniform4uiv(this.addr,t),en(e,t)}}function Ml(s){return s.version===0&&(s.compareFunction=Xc,s.needsUpdate=!0),s}function Jg(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_2D_SHADOW?r=Ml(Dd):r=Ld,e.setTexture2D(t||r,i)}function Zg(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture3D(t||Ud,i)}function jg(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_CUBE_SHADOW?r=Ml(Nd):r=Od,e.setTextureCube(t||r,i)}function Kg(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture2DArray(t||Bd,i)}function Qg(s){switch(s){case 5126:return Dg;case 35664:return Ng;case 35665:return Bg;case 35666:return Ug;case 35674:return Og;case 35675:return zg;case 35676:return kg;case 5124:case 35670:return Vg;case 35667:case 35671:return Gg;case 35668:case 35672:return Hg;case 35669:case 35673:return Wg;case 5125:return qg;case 36294:return Xg;case 36295:return Yg;case 36296:return $g;case 35678:case 36198:case 36298:case 36306:case 35682:return Jg;case 35679:case 36299:case 36307:return Zg;case 35680:case 36300:case 36308:case 36293:return jg;case 36289:case 36303:case 36311:case 36292:return Kg}}function tx(s,t){s.uniform1fv(this.addr,t)}function ex(s,t){let e=fr(t,this.size,2);s.uniform2fv(this.addr,e)}function nx(s,t){let e=fr(t,this.size,3);s.uniform3fv(this.addr,e)}function ix(s,t){let e=fr(t,this.size,4);s.uniform4fv(this.addr,e)}function sx(s,t){let e=fr(t,this.size,4);s.uniformMatrix2fv(this.addr,!1,e)}function rx(s,t){let e=fr(t,this.size,9);s.uniformMatrix3fv(this.addr,!1,e)}function ox(s,t){let e=fr(t,this.size,16);s.uniformMatrix4fv(this.addr,!1,e)}function ax(s,t){s.uniform1iv(this.addr,t)}function lx(s,t){s.uniform2iv(this.addr,t)}function cx(s,t){s.uniform3iv(this.addr,t)}function hx(s,t){s.uniform4iv(this.addr,t)}function ux(s,t){s.uniform1uiv(this.addr,t)}function dx(s,t){s.uniform2uiv(this.addr,t)}function fx(s,t){s.uniform3uiv(this.addr,t)}function px(s,t){s.uniform4uiv(this.addr,t)}function mx(s,t,e){let n=this.cache,i=t.length,r=vl(e,i);tn(n,r)||(s.uniform1iv(this.addr,r),en(n,r));let o;this.type===s.SAMPLER_2D_SHADOW?o=Ml(Dd):o=Ld;for(let a=0;a!==i;++a)e.setTexture2D(t[a]||o,r[a])}function gx(s,t,e){let n=this.cache,i=t.length,r=vl(e,i);tn(n,r)||(s.uniform1iv(this.addr,r),en(n,r));for(let o=0;o!==i;++o)e.setTexture3D(t[o]||Ud,r[o])}function xx(s,t,e){let n=this.cache,i=t.length,r=vl(e,i);tn(n,r)||(s.uniform1iv(this.addr,r),en(n,r));let o;this.type===s.SAMPLER_CUBE_SHADOW?o=Ml(Nd):o=Od;for(let a=0;a!==i;++a)e.setTextureCube(t[a]||o,r[a])}function yx(s,t,e){let n=this.cache,i=t.length,r=vl(e,i);tn(n,r)||(s.uniform1iv(this.addr,r),en(n,r));for(let o=0;o!==i;++o)e.setTexture2DArray(t[o]||Bd,r[o])}function _x(s){switch(s){case 5126:return tx;case 35664:return ex;case 35665:return nx;case 35666:return ix;case 35674:return sx;case 35675:return rx;case 35676:return ox;case 5124:case 35670:return ax;case 35667:case 35671:return lx;case 35668:case 35672:return cx;case 35669:case 35673:return hx;case 5125:return ux;case 36294:return dx;case 36295:return fx;case 36296:return px;case 35678:case 36198:case 36298:case 36306:case 35682:return mx;case 35679:case 36299:case 36307:return gx;case 35680:case 36300:case 36308:case 36293:return xx;case 36289:case 36303:case 36311:case 36292:return yx}}var ah=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=Qg(e.type)}},lh=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=_x(e.type)}},ch=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let i=this.seq;for(let r=0,o=i.length;r!==o;++r){let a=i[r];a.setValue(t,e[a.id],n)}}},rh=/(\w+)(\])?(\[|\.)?/g;function xd(s,t){s.seq.push(t),s.map[t.id]=t}function vx(s,t,e){let n=s.name,i=n.length;for(rh.lastIndex=0;;){let r=rh.exec(n),o=rh.lastIndex,a=r[1],c=r[2]==="]",l=r[3];if(c&&(a=a|0),l===void 0||l==="["&&o+2===i){xd(e,l===void 0?new ah(a,s,t):new lh(a,s,t));break}else{let d=e.map[a];d===void 0&&(d=new ch(a),xd(e,d)),e=d}}}var ur=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let o=0;o<n;++o){let a=t.getActiveUniform(e,o),c=t.getUniformLocation(e,a.name);vx(a,c,this)}let i=[],r=[];for(let o of this.seq)o.type===t.SAMPLER_2D_SHADOW||o.type===t.SAMPLER_CUBE_SHADOW||o.type===t.SAMPLER_2D_ARRAY_SHADOW?i.push(o):r.push(o);i.length>0&&(this.seq=i.concat(r))}setValue(t,e,n,i){let r=this.map[e];r!==void 0&&r.setValue(t,n,i)}setOptional(t,e,n){let i=e[n];i!==void 0&&this.setValue(t,n,i)}static upload(t,e,n,i){for(let r=0,o=e.length;r!==o;++r){let a=e[r],c=n[a.id];c.needsUpdate!==!1&&a.setValue(t,c.value,i)}}static seqWithValue(t,e){let n=[];for(let i=0,r=t.length;i!==r;++i){let o=t[i];o.id in e&&n.push(o)}return n}};function yd(s,t,e){let n=s.createShader(t);return s.shaderSource(n,e),s.compileShader(n),n}var Mx=37297,bx=0;function Sx(s,t){let e=s.split(`
`),n=[],i=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=i;o<r;o++){let a=o+1;n.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return n.join(`
`)}var _d=new se;function wx(s){pe._getMatrix(_d,pe.workingColorSpace,s);let t=`mat3( ${_d.elements.map(e=>e.toFixed(4))} )`;switch(pe.getTransfer(s)){case Nr:return[t,"LinearTransferOETF"];case we:return[t,"sRGBTransferOETF"];default:return Qt("WebGLProgram: Unsupported color space: ",s),[t,"LinearTransferOETF"]}}function vd(s,t,e){let n=s.getShaderParameter(t,s.COMPILE_STATUS),r=(s.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return e.toUpperCase()+`

`+r+`

`+Sx(s.getShaderSource(t),a)}else return r}function Ex(s,t){let e=wx(t);return[`vec4 ${s}( vec4 value ) {`,`	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var Ax={[Ic]:"Linear",[Pc]:"Reinhard",[Fc]:"Cineon",[Qr]:"ACESFilmic",[Dc]:"AgX",[Nc]:"Neutral",[Lc]:"Custom"};function Tx(s,t){let e=Ax[t];return e===void 0?(Qt("WebGLProgram: Unsupported toneMapping:",t),"vec3 "+s+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+s+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var yl=new X;function Cx(){pe.getLuminanceCoefficients(yl);let s=yl.x.toFixed(4),t=yl.y.toFixed(4),e=yl.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Rx(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(co).join(`
`)}function Ix(s){let t=[];for(let e in s){let n=s[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function Px(s,t){let e={},n=s.getProgramParameter(t,s.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){let r=s.getActiveAttrib(t,i),o=r.name,a=1;r.type===s.FLOAT_MAT2&&(a=2),r.type===s.FLOAT_MAT3&&(a=3),r.type===s.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:s.getAttribLocation(t,o),locationSize:a}}return e}function co(s){return s!==""}function Md(s,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return s.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function bd(s,t){return s.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Fx=/^[ \t]*#include +<([\w\d./]+)>/gm;function hh(s){return s.replace(Fx,Lx)}function Lx(s,t){let e=ue[t];if(e===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+t+">");return hh(e)}var Dx=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Sd(s){return s.replace(Dx,Nx)}function Nx(s,t,e,n){let i="";for(let r=parseInt(t);r<parseInt(e);r++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return i}function wd(s){let t=`precision ${s.precision} float;
	precision ${s.precision} int;
	precision ${s.precision} sampler2D;
	precision ${s.precision} samplerCube;
	precision ${s.precision} sampler3D;
	precision ${s.precision} sampler2DArray;
	precision ${s.precision} sampler2DShadow;
	precision ${s.precision} samplerCubeShadow;
	precision ${s.precision} sampler2DArrayShadow;
	precision ${s.precision} isampler2D;
	precision ${s.precision} isampler3D;
	precision ${s.precision} isamplerCube;
	precision ${s.precision} isampler2DArray;
	precision ${s.precision} usampler2D;
	precision ${s.precision} usampler3D;
	precision ${s.precision} usamplerCube;
	precision ${s.precision} usampler2DArray;
	`;return s.precision==="highp"?t+=`
#define HIGH_PRECISION`:s.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:s.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}var Bx={[bs]:"SHADOWMAP_TYPE_PCF",[ar]:"SHADOWMAP_TYPE_VSM"};function Ux(s){return Bx[s.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var Ox={[cr]:"ENVMAP_MODE_REFRACTION"};function zx(s){return s.envMap===!1?"ENVMAP_MODE_REFLECTION":Ox[s.envMapMode]||"ENVMAP_MODE_REFLECTION"}var kx={[Rc]:"ENVMAP_BLENDING_MULTIPLY",[Vu]:"ENVMAP_BLENDING_MIX",[Gu]:"ENVMAP_BLENDING_ADD"};function Vx(s){return s.envMap===!1?"ENVMAP_BLENDING_NONE":kx[s.combine]||"ENVMAP_BLENDING_NONE"}function Gx(s,t,e,n){let i=s.getContext(),r=e.defines,o=e.vertexShader,a=e.fragmentShader,c=Ux(e),l=e.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=zx(e),d=Vx(e),u=Rx(e),f=Ix(r),g=i.createProgram(),_,p,m=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(_=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,f].filter(co).join(`
`),_.length>0&&(_+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,f].filter(co).join(`
`),p.length>0&&(p+=`
`)):(_=[wd(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,f,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+e.diffuseRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexNormals?"#define HAS_NORMAL":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(co).join(`
`),p=[wd(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,f,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+l:"",e.envMap?"#define "+h:"",e.envMap?"#define "+d:"",e.envMapPMREM?"#define ENVMAP_MAX_LOD "+e.envMapMaxLod+".0":"",e.envMapPMREM?"#define ENVMAP_SIZE "+e.envMapSize+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.retroreflection?"#define USE_RETROREFLECTION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor?"#define USE_COLOR":"",e.vertexAlphas||e.batchingColor?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==gi?"#define TONE_MAPPING":"",e.toneMapping!==gi?ue.tonemapping_pars_fragment:"",e.toneMapping!==gi?Tx("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",ue.colorspace_pars_fragment,Ex("linearToOutputTexel",e.outputColorSpace),Cx(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(co).join(`
`)),o=hh(o),o=Md(o,e),o=bd(o,e),a=hh(a),a=Md(a,e),a=bd(a,e),o=Sd(o),a=Sd(a),e.isRawShaderMaterial!==!0&&(m=`#version 300 es
`,_=[u,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,p=["#define varying in",e.glslVersion===Yc?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Yc?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let x=m+_+o,w=m+p+a,v=yd(i,i.VERTEX_SHADER,x),b=yd(i,i.FRAGMENT_SHADER,w);i.attachShader(g,v),i.attachShader(g,b),e.index0AttributeName!==void 0?i.bindAttribLocation(g,0,e.index0AttributeName):e.hasPositionAttribute===!0&&i.bindAttribLocation(g,0,"position"),i.linkProgram(g);function M(N){if(s.debug.checkShaderErrors){let F=i.getProgramInfoLog(g)||"",U=i.getShaderInfoLog(v)||"",L=i.getShaderInfoLog(b)||"",C=F.trim(),B=U.trim(),O=L.trim(),G=!0,Y=!0;if(i.getProgramParameter(g,i.LINK_STATUS)===!1)if(G=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(i,g,v,b);else{let W=vd(i,v,"vertex"),Z=vd(i,b,"fragment");ee("WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(g,i.VALIDATE_STATUS)+`

Material Name: `+N.name+`
Material Type: `+N.type+`

Program Info Log: `+C+`
`+W+`
`+Z)}else C!==""?Qt("WebGLProgram: Program Info Log:",C):(B===""||O==="")&&(Y=!1);Y&&(N.diagnostics={runnable:G,programLog:C,vertexShader:{log:B,prefix:_},fragmentShader:{log:O,prefix:p}})}i.deleteShader(v),i.deleteShader(b),y=new ur(i,g),A=Px(i,g)}let y;this.getUniforms=function(){return y===void 0&&M(this),y};let A;this.getAttributes=function(){return A===void 0&&M(this),A};let k=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return k===!1&&(k=i.getProgramParameter(g,Mx)),k},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(g),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=bx++,this.cacheKey=t,this.usedTimes=1,this.program=g,this.vertexShader=v,this.fragmentShader=b,this}var Hx=0,uh=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t,e,n){let i=this._getShaderCacheForMaterial(t);return i.has(e)===!1&&(i.add(e),e.usedTimes++),i.has(n)===!1&&(i.add(n),n.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderStage(t){return this._getShaderStage(t.vertexShader)}getFragmentShaderStage(t){return this._getShaderStage(t.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new dh(t),e.set(t,n)),n}},dh=class{constructor(t){this.id=Hx++,this.code=t,this.usedTimes=0}};function Wx(s){return s===ls||s===ro||s===oo}function qx(s,t,e,n,i,r){let o=new er,a=new uh,c=new Set,l=[],h=new Map,d=n.logarithmicDepthBuffer,u={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function f(y){return c.add(y),y===0?"uv":`uv${y}`}function g(y,A,k,N,F,U){let L=N.fog,C=F.geometry,B=y.isMeshStandardMaterial||y.isMeshLambertMaterial||y.isMeshPhongMaterial?N.environment:null,O=y.isMeshStandardMaterial||y.isMeshLambertMaterial&&!y.envMap||y.isMeshPhongMaterial&&!y.envMap,G=t.get(y.envMap||B,O),Y=u[y.type],W=n.precision;y.precision!==null&&(W=n.getMaxPrecision(y.precision),W!==y.precision&&Qt("WebGLProgram.getParameters:",y.precision,"not supported, using",W,"instead."));let Z=C.morphAttributes.position||C.morphAttributes.normal||C.morphAttributes.color,et=Z!==void 0?Z.length:0,K=0;C.morphAttributes.position!==void 0&&(K=1),C.morphAttributes.normal!==void 0&&(K=2),C.morphAttributes.color!==void 0&&(K=3);let xt,tt,dt,Rt;if(Y){let It=yi[Y];xt=It.vertexShader,tt=It.fragmentShader}else{xt=y.vertexShader,tt=y.fragmentShader;let It=a.getVertexShaderStage(y),ge=a.getFragmentShaderStage(y);a.update(y,It,ge),dt=It.id,Rt=ge.id}let Nt=s.getRenderTarget(),Tt=s.state.buffers.depth.getReversed(),Ct=F.isInstancedMesh===!0,Xt=F.isBatchedMesh===!0,Yt=!!y.map,jt=!!y.matcap,me=!!G,Kt=me&&G.isPMREMTexture===!0,Fe=!!y.aoMap,ke=!!y.lightMap,re=!!y.bumpMap&&y.wireframe===!1,Ae=!!y.normalMap,Fn=!!y.displacementMap,_e=!!y.emissiveMap,Ce=!!y.metalnessMap,_n=!!y.roughnessMap,An=y.anisotropy>0,H=y.clearcoat>0,un=y.diffuseRoughness>0,Ie=y.dispersion>0,Pe=y.retroreflectivity>0,Et=y.iridescence>0,Ve=y.sheen>0,$t=y.transmission>0,ne=An&&!!y.anisotropyMap,P=H&&!!y.clearcoatMap,E=H&&!!y.clearcoatNormalMap,$=H&&!!y.clearcoatRoughnessMap,pt=un&&!!y.diffuseRoughnessMap,lt=Et&&!!y.iridescenceMap,vt=Et&&!!y.iridescenceThicknessMap,Mt=Ve&&!!y.sheenColorMap,st=Ve&&!!y.sheenRoughnessMap,rt=!!y.specularMap,bt=!!y.specularColorMap,V=!!y.specularIntensityMap,ot=$t&&!!y.transmissionMap,it=$t&&!!y.thicknessMap,yt=!!y.gradientMap,ft=!!y.alphaMap,_t=y.alphaTest>0,zt=!!y.alphaHash,Wt=!!y.extensions,mt=gi;y.toneMapped&&(Nt===null||Nt.isXRRenderTarget===!0)&&(mt=s.toneMapping);let qt=Kt?G.isCompressedCubeTexture?G.image[0].mipmaps:G.mipmaps:null,ae={shaderID:Y,shaderType:y.type,shaderName:y.name,vertexShader:xt,fragmentShader:tt,defines:y.defines,customVertexShaderID:dt,customFragmentShaderID:Rt,isRawShaderMaterial:y.isRawShaderMaterial===!0,glslVersion:y.glslVersion,precision:W,batching:Xt,batchingColor:Xt&&F._colorsTexture!==null,instancing:Ct,instancingColor:Ct&&F.instanceColor!==null,instancingMorph:Ct&&F.morphTexture!==null,outputColorSpace:Nt===null?s.outputColorSpace:Nt.isXRRenderTarget===!0?Nt.texture.colorSpace:pe.workingColorSpace,alphaToCoverage:!!y.alphaToCoverage,map:Yt,matcap:jt,envMap:me,envMapMode:me&&G.mapping,envMapPMREM:Kt,envMapMaxLod:Kt?qt.length-1:null,envMapSize:Kt?qt[0].width:null,aoMap:Fe,lightMap:ke,bumpMap:re,normalMap:Ae,displacementMap:Fn,emissiveMap:_e,normalMapObjectSpace:Ae&&y.normalMapType===qu,normalMapTangentSpace:Ae&&y.normalMapType===gl,packedNormalMap:Ae&&y.normalMapType===gl&&Wx(y.normalMap.format),metalnessMap:Ce,roughnessMap:_n,anisotropy:An,anisotropyMap:ne,clearcoat:H,clearcoatMap:P,clearcoatNormalMap:E,clearcoatRoughnessMap:$,diffuseRoughness:un,diffuseRoughnessMap:pt,dispersion:Ie,retroreflection:Pe,iridescence:Et,iridescenceMap:lt,iridescenceThicknessMap:vt,sheen:Ve,sheenColorMap:Mt,sheenRoughnessMap:st,specularMap:rt,specularColorMap:bt,specularIntensityMap:V,transmission:$t,transmissionMap:ot,thicknessMap:it,gradientMap:yt,opaque:y.transparent===!1&&y.blending===lr&&y.alphaToCoverage===!1,alphaMap:ft,alphaTest:_t,alphaHash:zt,combine:y.combine,mapUv:Yt&&f(y.map.channel),aoMapUv:Fe&&f(y.aoMap.channel),lightMapUv:ke&&f(y.lightMap.channel),bumpMapUv:re&&f(y.bumpMap.channel),normalMapUv:Ae&&f(y.normalMap.channel),displacementMapUv:Fn&&f(y.displacementMap.channel),emissiveMapUv:_e&&f(y.emissiveMap.channel),metalnessMapUv:Ce&&f(y.metalnessMap.channel),roughnessMapUv:_n&&f(y.roughnessMap.channel),anisotropyMapUv:ne&&f(y.anisotropyMap.channel),clearcoatMapUv:P&&f(y.clearcoatMap.channel),clearcoatNormalMapUv:E&&f(y.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:$&&f(y.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:pt&&f(y.diffuseRoughnessMap.channel),iridescenceMapUv:lt&&f(y.iridescenceMap.channel),iridescenceThicknessMapUv:vt&&f(y.iridescenceThicknessMap.channel),sheenColorMapUv:Mt&&f(y.sheenColorMap.channel),sheenRoughnessMapUv:st&&f(y.sheenRoughnessMap.channel),specularMapUv:rt&&f(y.specularMap.channel),specularColorMapUv:bt&&f(y.specularColorMap.channel),specularIntensityMapUv:V&&f(y.specularIntensityMap.channel),transmissionMapUv:ot&&f(y.transmissionMap.channel),thicknessMapUv:it&&f(y.thicknessMap.channel),alphaMapUv:ft&&f(y.alphaMap.channel),vertexTangents:!!C.attributes.tangent&&(Ae||An),vertexNormals:!!C.attributes.normal,vertexColors:y.vertexColors,vertexAlphas:y.vertexColors===!0&&!!C.attributes.color&&C.attributes.color.itemSize===4,pointsUvs:F.isPoints===!0&&!!C.attributes.uv&&(Yt||ft),fog:!!L,useFog:y.fog===!0,fogExp2:!!L&&L.isFogExp2,flatShading:y.wireframe===!1&&(y.flatShading===!0||C.attributes.normal===void 0&&Ae===!1&&(y.isMeshLambertMaterial||y.isMeshPhongMaterial||y.isMeshStandardMaterial||y.isMeshPhysicalMaterial)),sizeAttenuation:y.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:Tt,skinning:F.isSkinnedMesh===!0,hasPositionAttribute:C.attributes.position!==void 0,morphTargets:C.morphAttributes.position!==void 0,morphNormals:C.morphAttributes.normal!==void 0,morphColors:C.morphAttributes.color!==void 0,morphTargetsCount:et,morphTextureStride:K,numSunLights:A.sun.length,numDirLights:A.directional.length,numPointLights:A.point.length,numSpotLights:A.spot.length,numSpotLightMaps:A.spotLightMap.length,numRectAreaLights:A.rectArea.length,numHemiLights:A.hemi.length,numSunLightShadows:A.sunShadowMap.length,numDirLightShadows:A.directionalShadowMap.length,numPointLightShadows:A.pointShadowMap.length,numSpotLightShadows:A.spotShadowMap.length,numSpotLightShadowsWithMaps:A.numSpotLightShadowsWithMaps,numLightProbes:A.numLightProbes,numLightProbeGrids:U.filter(It=>It.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:y.dithering,shadowMapEnabled:s.shadowMap.enabled&&k.length>0,shadowMapType:s.shadowMap.type,toneMapping:mt,decodeVideoTexture:Yt&&y.map.isVideoTexture===!0&&pe.getTransfer(y.map.colorSpace)===we,decodeVideoTextureEmissive:_e&&y.emissiveMap.isVideoTexture===!0&&pe.getTransfer(y.emissiveMap.colorSpace)===we,premultipliedAlpha:y.premultipliedAlpha,doubleSided:y.side===mi,flipSided:y.side===ln,useDepthPacking:y.depthPacking>=0,depthPacking:y.depthPacking||0,index0AttributeName:y.index0AttributeName,extensionClipCullDistance:Wt&&y.extensions.clipCullDistance===!0&&e.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Wt&&y.extensions.multiDraw===!0||Xt)&&e.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:e.has("KHR_parallel_shader_compile"),customProgramCacheKey:y.customProgramCacheKey()};return ae.vertexUv1s=c.has(1),ae.vertexUv2s=c.has(2),ae.vertexUv3s=c.has(3),c.clear(),ae}function _(y){let A=[];if(y.shaderID?A.push(y.shaderID):(A.push(y.customVertexShaderID),A.push(y.customFragmentShaderID)),y.defines!==void 0)for(let k in y.defines)A.push(k),A.push(y.defines[k]);return y.isRawShaderMaterial===!1&&(p(A,y),m(A,y),A.push(s.outputColorSpace)),A.push(y.customProgramCacheKey),A.join()}function p(y,A){y.push(A.precision),y.push(A.outputColorSpace),y.push(A.envMapMode),y.push(A.envMapPMREM),y.push(A.envMapMaxLod),y.push(A.envMapSize),y.push(A.mapUv),y.push(A.alphaMapUv),y.push(A.lightMapUv),y.push(A.aoMapUv),y.push(A.bumpMapUv),y.push(A.normalMapUv),y.push(A.displacementMapUv),y.push(A.emissiveMapUv),y.push(A.metalnessMapUv),y.push(A.roughnessMapUv),y.push(A.anisotropyMapUv),y.push(A.clearcoatMapUv),y.push(A.clearcoatNormalMapUv),y.push(A.clearcoatRoughnessMapUv),y.push(A.diffuseRoughnessMapUv),y.push(A.iridescenceMapUv),y.push(A.iridescenceThicknessMapUv),y.push(A.sheenColorMapUv),y.push(A.sheenRoughnessMapUv),y.push(A.specularMapUv),y.push(A.specularColorMapUv),y.push(A.specularIntensityMapUv),y.push(A.transmissionMapUv),y.push(A.thicknessMapUv),y.push(A.combine),y.push(A.fogExp2),y.push(A.sizeAttenuation),y.push(A.morphTargetsCount),y.push(A.numSunLights),y.push(A.numDirLights),y.push(A.numPointLights),y.push(A.numSpotLights),y.push(A.numSpotLightMaps),y.push(A.numHemiLights),y.push(A.numRectAreaLights),y.push(A.numSunLightShadows),y.push(A.numDirLightShadows),y.push(A.numPointLightShadows),y.push(A.numSpotLightShadows),y.push(A.numSpotLightShadowsWithMaps),y.push(A.numLightProbes),y.push(A.numLightProbeGrids),y.push(A.shadowMapType),y.push(A.toneMapping),y.push(A.numClippingPlanes),y.push(A.numClipIntersection),y.push(A.depthPacking)}function m(y,A){o.disableAll(),A.instancing&&o.enable(0),A.instancingColor&&o.enable(1),A.instancingMorph&&o.enable(2),A.matcap&&o.enable(3),A.envMap&&o.enable(4),A.normalMapObjectSpace&&o.enable(5),A.normalMapTangentSpace&&o.enable(6),A.clearcoat&&o.enable(7),A.iridescence&&o.enable(8),A.alphaTest&&o.enable(9),A.vertexColors&&o.enable(10),A.vertexAlphas&&o.enable(11),A.vertexUv1s&&o.enable(12),A.vertexUv2s&&o.enable(13),A.vertexUv3s&&o.enable(14),A.vertexTangents&&o.enable(15),A.anisotropy&&o.enable(16),A.alphaHash&&o.enable(17),A.batching&&o.enable(18),A.dispersion&&o.enable(19),A.retroreflection&&o.enable(24),A.diffuseRoughness&&o.enable(25),A.batchingColor&&o.enable(20),A.gradientMap&&o.enable(21),A.packedNormalMap&&o.enable(22),A.vertexNormals&&o.enable(23),y.push(o.mask),o.disableAll(),A.fog&&o.enable(0),A.useFog&&o.enable(1),A.flatShading&&o.enable(2),A.logarithmicDepthBuffer&&o.enable(3),A.reversedDepthBuffer&&o.enable(4),A.skinning&&o.enable(5),A.morphTargets&&o.enable(6),A.morphNormals&&o.enable(7),A.morphColors&&o.enable(8),A.premultipliedAlpha&&o.enable(9),A.shadowMapEnabled&&o.enable(10),A.doubleSided&&o.enable(11),A.flipSided&&o.enable(12),A.useDepthPacking&&o.enable(13),A.dithering&&o.enable(14),A.transmission&&o.enable(15),A.sheen&&o.enable(16),A.opaque&&o.enable(17),A.pointsUvs&&o.enable(18),A.decodeVideoTexture&&o.enable(19),A.decodeVideoTextureEmissive&&o.enable(20),A.alphaToCoverage&&o.enable(21),A.numLightProbeGrids>0&&o.enable(22),A.hasPositionAttribute&&o.enable(23),y.push(o.mask)}function x(y){let A=u[y.type],k;if(A){let N=yi[A];k=rd.clone(N.uniforms)}else k=y.uniforms;return k}function w(y,A){let k=h.get(A);return k!==void 0?++k.usedTimes:(k=new Gx(s,A,y,i),l.push(k),h.set(A,k)),k}function v(y){if(--y.usedTimes===0){let A=l.indexOf(y);l[A]=l[l.length-1],l.pop(),h.delete(y.cacheKey),y.destroy()}}function b(y){a.remove(y)}function M(){a.dispose()}return{getParameters:g,getProgramCacheKey:_,getUniforms:x,acquireProgram:w,releaseProgram:v,releaseShaderCache:b,programs:l,dispose:M}}function Xx(){let s=new WeakMap;function t(o){return s.has(o)}function e(o){let a=s.get(o);return a===void 0&&(a={},s.set(o,a)),a}function n(o){s.delete(o)}function i(o,a,c){s.get(o)[a]=c}function r(){s=new WeakMap}return{has:t,get:e,remove:n,update:i,dispose:r}}function Yx(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.material.id!==t.material.id?s.material.id-t.material.id:s.materialVariant!==t.materialVariant?s.materialVariant-t.materialVariant:s.z!==t.z?s.z-t.z:s.id-t.id}function Ed(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.z!==t.z?t.z-s.z:s.id-t.id}function Ad(){let s=[],t=0,e=[],n=[],i=[];function r(){t=0,e.length=0,n.length=0,i.length=0}function o(u){let f=0;return u.isInstancedMesh&&(f+=2),u.isSkinnedMesh&&(f+=1),f}function a(u,f,g,_,p,m){let x=s[t];return x===void 0?(x={id:u.id,object:u,geometry:f,material:g,materialVariant:o(u),groupOrder:_,renderOrder:u.renderOrder,z:p,group:m},s[t]=x):(x.id=u.id,x.object=u,x.geometry=f,x.material=g,x.materialVariant=o(u),x.groupOrder=_,x.renderOrder=u.renderOrder,x.z=p,x.group=m),t++,x}function c(u,f,g,_,p,m,x){x.reversedDepth===!0&&(p=-p);let w=a(u,f,g,_,p,m);g.transmission>0?n.push(w):g.transparent===!0?i.push(w):e.push(w)}function l(u,f,g,_,p,m){let x=a(u,f,g,_,p,m);g.transmission>0?n.unshift(x):g.transparent===!0?i.unshift(x):e.unshift(x)}function h(u,f){e.length>1&&e.sort(u||Yx),n.length>1&&n.sort(f||Ed),i.length>1&&i.sort(f||Ed)}function d(){for(let u=t,f=s.length;u<f;u++){let g=s[u];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:e,transmissive:n,transparent:i,init:r,push:c,unshift:l,finish:d,sort:h}}function $x(){let s=new WeakMap;function t(n,i){let r=s.get(n),o;return r===void 0?(o=new Ad,s.set(n,[o])):i>=r.length?(o=new Ad,r.push(o)):o=r[i],o}function e(){s=new WeakMap}return{get:t,dispose:e}}function Jx(){let s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={direction:new X,color:new Zt};break;case"SpotLight":e={position:new X,direction:new X,color:new Zt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new X,color:new Zt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new X,skyColor:new Zt,groundColor:new Zt};break;case"RectAreaLight":e={color:new Zt,position:new X,halfWidth:new X,halfHeight:new X};break}return s[t.id]=e,e}}}function Zx(){let s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new he};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new he};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new he,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[t.id]=e,e}}}var jx=0;function Kx(s,t){return(t.castShadow?2:0)-(s.castShadow?2:0)+(t.map?1:0)-(s.map?1:0)}function Qx(s){let t=new Jx,e=Zx(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new X);let i=new X,r=new Re,o=new Re;function a(l){let h=0,d=0,u=0;for(let U=0;U<9;U++)n.probe[U].set(0,0,0);let f=0,g=0,_=0,p=0,m=0,x=0,w=0,v=0,b=0,M=0,y=0,A=0,k=0,N=0;l.sort(Kx);for(let U=0,L=l.length;U<L;U++){let C=l[U],B=C.color,O=C.intensity,G=C.distance,Y=null;if(C.shadow&&C.shadow.map&&(C.shadow.map.texture.format===ls?Y=C.shadow.map.texture:Y=C.shadow.map.depthTexture||C.shadow.map.texture),C.isAmbientLight)h+=B.r*O,d+=B.g*O,u+=B.b*O;else if(C.isLightProbe){for(let W=0;W<9;W++)n.probe[W].addScaledVector(C.sh.coefficients[W],O);N++}else if(C.isSunLight){let W=t.get(C);if(W.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){let Z=C.shadow,et=e.get(C);et.shadowIntensity=Z.intensity,et.shadowBias=Z.bias,et.shadowNormalBias=Z.normalBias,et.shadowRadius=Z.radius,et.shadowMapSize.copy(Z.mapSize).multiply(Z.getFrameExtents()),n.sunShadow[g]=et,n.sunShadowMap[g]=Y;let K=Z.getViewportCount();for(let xt=0;xt<K;xt++)n.sunShadowMatrix[_+xt]=Z.getMatrix(xt),n.sunShadowCascade[_+xt]=Z._cascadeData[xt];_+=K,g++}n.sun[f]=W,f++}else if(C.isDirectionalLight){let W=t.get(C);if(W.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){let Z=C.shadow,et=e.get(C);et.shadowIntensity=Z.intensity,et.shadowBias=Z.bias,et.shadowNormalBias=Z.normalBias,et.shadowRadius=Z.radius,et.shadowMapSize=Z.mapSize,n.directionalShadow[p]=et,n.directionalShadowMap[p]=Y,n.directionalShadowMatrix[p]=C.shadow.matrix,b++}n.directional[p]=W,p++}else if(C.isSpotLight){let W=t.get(C);W.position.setFromMatrixPosition(C.matrixWorld),W.color.copy(B).multiplyScalar(O),W.distance=G,W.coneCos=Math.cos(C.angle),W.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),W.decay=C.decay,n.spot[x]=W;let Z=C.shadow;if(C.map&&(n.spotLightMap[A]=C.map,A++,Z.updateMatrices(C),C.castShadow&&k++),n.spotLightMatrix[x]=Z.matrix,C.castShadow){let et=e.get(C);et.shadowIntensity=Z.intensity,et.shadowBias=Z.bias,et.shadowNormalBias=Z.normalBias,et.shadowRadius=Z.radius,et.shadowMapSize=Z.mapSize,n.spotShadow[x]=et,n.spotShadowMap[x]=Y,y++}x++}else if(C.isRectAreaLight){let W=t.get(C);W.color.copy(B).multiplyScalar(O),W.halfWidth.set(C.width*.5,0,0),W.halfHeight.set(0,C.height*.5,0),n.rectArea[w]=W,w++}else if(C.isPointLight){let W=t.get(C);if(W.color.copy(C.color).multiplyScalar(C.intensity),W.distance=C.distance,W.decay=C.decay,C.castShadow){let Z=C.shadow,et=e.get(C);et.shadowIntensity=Z.intensity,et.shadowBias=Z.bias,et.shadowNormalBias=Z.normalBias,et.shadowRadius=Z.radius,et.shadowMapSize=Z.mapSize,et.shadowCameraNear=Z.camera.near,et.shadowCameraFar=Z.camera.far,n.pointShadow[m]=et,n.pointShadowMap[m]=Y,n.pointShadowMatrix[m]=C.shadow.matrix,M++}n.point[m]=W,m++}else if(C.isHemisphereLight){let W=t.get(C);W.skyColor.copy(C.color).multiplyScalar(O),W.groundColor.copy(C.groundColor).multiplyScalar(O),n.hemi[v]=W,v++}}w>0&&(s.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Lt.LTC_FLOAT_1,n.rectAreaLTC2=Lt.LTC_FLOAT_2):(n.rectAreaLTC1=Lt.LTC_HALF_1,n.rectAreaLTC2=Lt.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=d,n.ambient[2]=u;let F=n.hash;(F.sunLength!==f||F.directionalLength!==p||F.pointLength!==m||F.spotLength!==x||F.rectAreaLength!==w||F.hemiLength!==v||F.numSunShadows!==g||F.numDirectionalShadows!==b||F.numPointShadows!==M||F.numSpotShadows!==y||F.numSpotMaps!==A||F.numLightProbes!==N)&&(n.sun.length=f,n.directional.length=p,n.spot.length=x,n.rectArea.length=w,n.point.length=m,n.hemi.length=v,n.sunShadow.length=g,n.sunShadowMap.length=g,n.sunShadowMatrix.length=_,n.sunShadowCascade.length=_,n.directionalShadow.length=b,n.directionalShadowMap.length=b,n.directionalShadowMatrix.length=b,n.pointShadow.length=M,n.pointShadowMap.length=M,n.pointShadowMatrix.length=M,n.spotShadow.length=y,n.spotShadowMap.length=y,n.spotLightMatrix.length=y+A-k,n.spotLightMap.length=A,n.numSpotLightShadowsWithMaps=k,n.numLightProbes=N,F.sunLength=f,F.directionalLength=p,F.pointLength=m,F.spotLength=x,F.rectAreaLength=w,F.hemiLength=v,F.numSunShadows=g,F.numDirectionalShadows=b,F.numPointShadows=M,F.numSpotShadows=y,F.numSpotMaps=A,F.numLightProbes=N,n.version=jx++)}function c(l,h){let d=0,u=0,f=0,g=0,_=0,p=0,m=h.matrixWorldInverse;for(let x=0,w=l.length;x<w;x++){let v=l[x];if(v.isSunLight){let b=n.sun[d];b.direction.setFromMatrixPosition(v.matrixWorld),b.direction.transformDirection(m),d++}else if(v.isDirectionalLight){let b=n.directional[u];b.direction.setFromMatrixPosition(v.matrixWorld),i.setFromMatrixPosition(v.target.matrixWorld),b.direction.sub(i),b.direction.transformDirection(m),u++}else if(v.isSpotLight){let b=n.spot[g];b.position.setFromMatrixPosition(v.matrixWorld),b.position.applyMatrix4(m),b.direction.setFromMatrixPosition(v.matrixWorld),i.setFromMatrixPosition(v.target.matrixWorld),b.direction.sub(i),b.direction.transformDirection(m),g++}else if(v.isRectAreaLight){let b=n.rectArea[_];b.position.setFromMatrixPosition(v.matrixWorld),b.position.applyMatrix4(m),o.identity(),r.copy(v.matrixWorld),r.premultiply(m),o.extractRotation(r),b.halfWidth.set(v.width*.5,0,0),b.halfHeight.set(0,v.height*.5,0),b.halfWidth.applyMatrix4(o),b.halfHeight.applyMatrix4(o),_++}else if(v.isPointLight){let b=n.point[f];b.position.setFromMatrixPosition(v.matrixWorld),b.position.applyMatrix4(m),f++}else if(v.isHemisphereLight){let b=n.hemi[p];b.direction.setFromMatrixPosition(v.matrixWorld),b.direction.transformDirection(m),p++}}}return{setup:a,setupView:c,state:n}}function Td(s){let t=new Qx(s),e=[],n=[],i=[];function r(d){h.camera=d,e.length=0,n.length=0,i.length=0}function o(d){d.isLightProbeGrid?i.push(d):e.push(d)}function a(d){n.push(d)}function c(){t.setup(e),i.sort((d,u)=>d.priority-u.priority||d.id-u.id)}function l(d){t.setupView(e,d)}let h={lightsArray:e,shadowsArray:n,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:a}}function ty(s){let t=new WeakMap;function e(i,r=0){let o=t.get(i),a;return o===void 0?(a=new Td(s),t.set(i,[a])):r>=o.length?(a=new Td(s),o.push(a)):a=o[r],a}function n(){t=new WeakMap}return{get:e,dispose:n}}var ey=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,ny=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,iy=[new X(1,0,0),new X(-1,0,0),new X(0,1,0),new X(0,-1,0),new X(0,0,1),new X(0,0,-1)],sy=[new X(0,-1,0),new X(0,-1,0),new X(0,0,1),new X(0,0,-1),new X(0,-1,0),new X(0,-1,0)],Cd=new Re,lo=new X,oh=new X;function ry(s,t,e){let n=new is,i=new he,r=new he,o=new Ue,a=new ga,c=new xa,l={},h=e.maxTextureSize,d={[as]:ln,[ln]:as,[mi]:mi},u=new pi({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new he},radius:{value:4}},vertexShader:ey,fragmentShader:ny}),f=u.clone();f.defines.HORIZONTAL_PASS=1;let g=new Li;g.setAttribute("position",new di(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new Ze(g,u),p=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=bs;let m=this.type;this.render=function(M,y,A){if(p.enabled===!1||p.autoUpdate===!1&&p.needsUpdate===!1||M.length===0)return;this.type===bu&&(Qt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=bs);let k=s.getRenderTarget(),N=s.getActiveCubeFace(),F=s.getActiveMipmapLevel(),U=s.state;U.setBlending(Ss),U.buffers.depth.getReversed()===!0?U.buffers.color.setClear(0,0,0,0):U.buffers.color.setClear(1,1,1,1),U.buffers.depth.setTest(!0),U.setScissorTest(!1);let L=m!==this.type;L&&y.traverse(function(C){C.material&&(Array.isArray(C.material)?C.material.forEach(B=>B.needsUpdate=!0):C.material.needsUpdate=!0)});for(let C=0,B=M.length;C<B;C++){let O=M[C],G=O.shadow;if(G===void 0){Qt("WebGLShadowMap:",O,"has no shadow.");continue}if(G.autoUpdate===!1&&G.needsUpdate===!1)continue;i.copy(G.mapSize);let Y=G.getFrameExtents();i.multiply(Y),r.copy(G.mapSize),(i.x>h||i.y>h)&&(i.x>h&&(r.x=Math.floor(h/Y.x),i.x=r.x*Y.x,G.mapSize.x=r.x),i.y>h&&(r.y=Math.floor(h/Y.y),i.y=r.y*Y.y,G.mapSize.y=r.y));let W=s.state.buffers.depth.getReversed();if(G.camera._reversedDepth=W,G.map===null||L===!0){if(G.map!==null&&(G.map.depthTexture!==null&&(G.map.depthTexture.dispose(),G.map.depthTexture=null),G.map.dispose()),this.type===ar){if(O.isPointLight){Qt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}G.map=new Bn(i.x,i.y,{format:ls,type:si,minFilter:bn,magFilter:bn,generateMipmaps:!1}),G.map.texture.name=O.name+".shadowMap",G.map.depthTexture=new Ni(i.x,i.y,ii),G.map.depthTexture.name=O.name+".shadowMapDepth",G.map.depthTexture.format=Pi,G.map.depthTexture.compareFunction=null,G.map.depthTexture.minFilter=an,G.map.depthTexture.magFilter=an}else O.isPointLight?(G.map=new ho(i.x),G.map.depthTexture=new Gr(i.x,ni)):(G.map=new Bn(i.x,i.y),G.map.depthTexture=new Ni(i.x,i.y,ni)),G.map.depthTexture.name=O.name+".shadowMap",G.map.depthTexture.format=Pi,this.type===bs?(G.map.depthTexture.compareFunction=W?qc:Wc,G.map.depthTexture.minFilter=bn,G.map.depthTexture.magFilter=bn):(G.map.depthTexture.compareFunction=null,G.map.depthTexture.minFilter=an,G.map.depthTexture.magFilter=an);G.camera.updateProjectionMatrix()}G.map.isWebGLCubeRenderTarget!==!0&&(G.map.width!==i.x||G.map.height!==i.y)&&G.map.setSize(i.x,i.y);let Z=G.map.isWebGLCubeRenderTarget?6:G.getViewportCount();O.isPointLight!==!0&&G.updateMatrices(O,A);let et=(G.camera.layers.mask&4294967294)!==0?G.camera.layers:A.layers;for(let K=0;K<Z;K++){let xt=G.getCamera(K);if(O.isPointLight){let tt=G.camera,dt=G.matrix,Rt=O.distance||tt.far;Rt!==tt.far&&(tt.far=Rt,tt.updateProjectionMatrix()),lo.setFromMatrixPosition(O.matrixWorld),tt.position.copy(lo),oh.copy(tt.position),oh.add(iy[K]),tt.up.copy(sy[K]),tt.lookAt(oh),tt.updateMatrixWorld(),dt.makeTranslation(-lo.x,-lo.y,-lo.z),Cd.multiplyMatrices(tt.projectionMatrix,tt.matrixWorldInverse),G._frustum.setFromProjectionMatrix(Cd,tt.coordinateSystem,tt.reversedDepth)}if(G.map.isWebGLCubeRenderTarget)s.setRenderTarget(G.map,K),s.clear();else{K===0&&(s.setRenderTarget(G.map),s.clear());let tt=G.getViewport(K);o.set(r.x*tt.x,r.y*tt.y,r.x*tt.z,r.y*tt.w),U.viewport(o)}n=G.getFrustum(K),v(y,A,xt,O,et,this.type)}G.isPointLightShadow!==!0&&this.type===ar&&x(G,A),G.needsUpdate=!1}m=this.type,p.needsUpdate=!1,s.setRenderTarget(k,N,F)};function x(M,y){let A=t.update(_);u.defines.VSM_SAMPLES!==M.blurSamples&&(u.defines.VSM_SAMPLES=M.blurSamples,f.defines.VSM_SAMPLES=M.blurSamples,u.needsUpdate=!0,f.needsUpdate=!0),M.mapPass===null?M.mapPass=new Bn(i.x,i.y,{format:ls,type:si}):(M.mapPass.width!==M.map.width||M.mapPass.height!==M.map.height)&&M.mapPass.setSize(M.map.width,M.map.height),u.uniforms.shadow_pass.value=M.map.depthTexture,u.uniforms.resolution.value.set(M.map.width,M.map.height),u.uniforms.radius.value=M.radius,s.setRenderTarget(M.mapPass),s.clear(),s.renderBufferDirect(y,null,A,u,_,null),f.uniforms.shadow_pass.value=M.mapPass.texture,f.uniforms.resolution.value.set(M.map.width,M.map.height),f.uniforms.radius.value=M.radius,s.setRenderTarget(M.map),s.clear(),s.renderBufferDirect(y,null,A,f,_,null)}function w(M,y,A,k){let N=null,F=A.isPointLight===!0?M.customDistanceMaterial:M.customDepthMaterial;if(F!==void 0)N=F;else if(N=A.isPointLight===!0?c:a,s.localClippingEnabled&&y.clipShadows===!0&&Array.isArray(y.clippingPlanes)&&y.clippingPlanes.length!==0||y.displacementMap&&y.displacementScale!==0||y.alphaMap&&y.alphaTest>0||y.map&&y.alphaTest>0||y.alphaToCoverage===!0){let U=N.uuid,L=y.uuid,C=l[U];C===void 0&&(C={},l[U]=C);let B=C[L];B===void 0&&(B=N.clone(),C[L]=B,y.addEventListener("dispose",b)),N=B}if(N.visible=y.visible,N.wireframe=y.wireframe,k===ar?N.side=y.shadowSide!==null?y.shadowSide:y.side:N.side=y.shadowSide!==null?y.shadowSide:d[y.side],N.alphaMap=y.alphaMap,N.alphaTest=y.alphaToCoverage===!0?.5:y.alphaTest,N.map=y.map,N.clipShadows=y.clipShadows,N.clippingPlanes=y.clippingPlanes,N.clipIntersection=y.clipIntersection,N.displacementMap=y.displacementMap,N.displacementScale=y.displacementScale,N.displacementBias=y.displacementBias,N.wireframeLinewidth=y.wireframeLinewidth,N.linewidth=y.linewidth,A.isPointLight===!0&&N.isMeshDistanceMaterial===!0){let U=s.properties.get(N);U.light=A}return N}function v(M,y,A,k,N,F){if(M.visible===!1)return;if(M.layers.test(N)&&(M.isMesh||M.isLine||M.isPoints)&&(M.castShadow||M.receiveShadow&&F===ar)&&(!M.frustumCulled||M.intersectsFrustum(n))){M.modelViewMatrix.multiplyMatrices(A.matrixWorldInverse,M.matrixWorld);let C=t.update(M),B=M.material;if(Array.isArray(B)){let O=C.groups;for(let G=0,Y=O.length;G<Y;G++){let W=O[G],Z=B[W.materialIndex];if(Z&&Z.visible){let et=w(M,Z,k,F);M.onBeforeShadow(s,M,y,A,C,et,W),s.renderBufferDirect(A,null,C,et,M,W),M.onAfterShadow(s,M,y,A,C,et,W)}}}else if(B.visible){let O=w(M,B,k,F);M.onBeforeShadow(s,M,y,A,C,O,null),s.renderBufferDirect(A,null,C,O,M,null),M.onAfterShadow(s,M,y,A,C,O,null)}}let L=M.children;for(let C=0,B=L.length;C<B;C++)v(L[C],y,A,k,N,F)}function b(M){M.target.removeEventListener("dispose",b);for(let A in l){let k=l[A],N=M.target.uuid;N in k&&(k[N].dispose(),delete k[N])}}}function oy(s,t){function e(){let V=!1,ot=new Ue,it=null,yt=new Ue(0,0,0,0);return{setMask:function(ft){it!==ft&&!V&&(s.colorMask(ft,ft,ft,ft),it=ft)},setLocked:function(ft){V=ft},setClear:function(ft,_t,zt,Wt,mt){mt===!0&&(ft*=Wt,_t*=Wt,zt*=Wt),ot.set(ft,_t,zt,Wt),yt.equals(ot)===!1&&(s.clearColor(ft,_t,zt,Wt),yt.copy(ot))},reset:function(){V=!1,it=null,yt.set(-1,0,0,0)}}}function n(){let V=!1,ot=!1,it=null,yt=null,ft=null;return{setReversed:function(_t){if(ot!==_t){let zt=t.get("EXT_clip_control");_t?zt.clipControlEXT(zt.LOWER_LEFT_EXT,zt.ZERO_TO_ONE_EXT):zt.clipControlEXT(zt.LOWER_LEFT_EXT,zt.NEGATIVE_ONE_TO_ONE_EXT),ot=_t;let Wt=ft;ft=null,this.setClear(Wt)}},getReversed:function(){return ot},setTest:function(_t){_t?Tt(s.DEPTH_TEST):Ct(s.DEPTH_TEST)},setMask:function(_t){it!==_t&&!V&&(s.depthMask(_t),it=_t)},setFunc:function(_t){if(ot&&(_t=nd[_t]),yt!==_t){switch(_t){case Qo:s.depthFunc(s.NEVER);break;case ta:s.depthFunc(s.ALWAYS);break;case ea:s.depthFunc(s.LESS);break;case js:s.depthFunc(s.LEQUAL);break;case na:s.depthFunc(s.EQUAL);break;case ia:s.depthFunc(s.GEQUAL);break;case sa:s.depthFunc(s.GREATER);break;case ra:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}yt=_t}},setLocked:function(_t){V=_t},setClear:function(_t){ft!==_t&&(ft=_t,ot&&(_t=1-_t),s.clearDepth(_t))},reset:function(){V=!1,it=null,yt=null,ft=null,ot=!1}}}function i(){let V=!1,ot=null,it=null,yt=null,ft=null,_t=null,zt=null,Wt=null,mt=null;return{setTest:function(qt){V||(qt?Tt(s.STENCIL_TEST):Ct(s.STENCIL_TEST))},setMask:function(qt){ot!==qt&&!V&&(s.stencilMask(qt),ot=qt)},setFunc:function(qt,ae,It){(it!==qt||yt!==ae||ft!==It)&&(s.stencilFunc(qt,ae,It),it=qt,yt=ae,ft=It)},setOp:function(qt,ae,It){(_t!==qt||zt!==ae||Wt!==It)&&(s.stencilOp(qt,ae,It),_t=qt,zt=ae,Wt=It)},setLocked:function(qt){V=qt},setClear:function(qt){mt!==qt&&(s.clearStencil(qt),mt=qt)},reset:function(){V=!1,ot=null,it=null,yt=null,ft=null,_t=null,zt=null,Wt=null,mt=null}}}let r=new e,o=new n,a=new i,c={},l=new WeakMap,h={},d={},u={},f=new WeakMap,g=[],_=null,p=!1,m=null,x=null,w=null,v=null,b=null,M=null,y=null,A=new Zt(0,0,0),k=0,N=!1,F=null,U=null,L=null,C=null,B=null,O=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS),G=!1,Y=0,W=s.getParameter(s.VERSION);W.indexOf("WebGL")!==-1?(Y=parseFloat(/^WebGL (\d)/.exec(W)[1]),G=Y>=1):W.indexOf("OpenGL ES")!==-1&&(Y=parseFloat(/^OpenGL ES (\d)/.exec(W)[1]),G=Y>=2);let Z=null,et={},K=s.getParameter(s.SCISSOR_BOX),xt=s.getParameter(s.VIEWPORT),tt=new Ue().fromArray(K),dt=new Ue().fromArray(xt);function Rt(V,ot,it,yt){let ft=new Uint8Array(4),_t=s.createTexture();s.bindTexture(V,_t),s.texParameteri(V,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(V,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let zt=0;zt<it;zt++)V===s.TEXTURE_3D||V===s.TEXTURE_2D_ARRAY?s.texImage3D(ot,0,s.RGBA,1,1,yt,0,s.RGBA,s.UNSIGNED_BYTE,ft):s.texImage2D(ot+zt,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,ft);return _t}let Nt={};Nt[s.TEXTURE_2D]=Rt(s.TEXTURE_2D,s.TEXTURE_2D,1),Nt[s.TEXTURE_CUBE_MAP]=Rt(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),Nt[s.TEXTURE_2D_ARRAY]=Rt(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),Nt[s.TEXTURE_3D]=Rt(s.TEXTURE_3D,s.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),Tt(s.DEPTH_TEST),o.setFunc(js),re(!1),Ae(Sc),Tt(s.CULL_FACE),Fe(Ss);function Tt(V){h[V]!==!0&&(s.enable(V),h[V]=!0)}function Ct(V){h[V]!==!1&&(s.disable(V),h[V]=!1)}function Xt(V,ot){return u[V]!==ot?(s.bindFramebuffer(V,ot),u[V]=ot,V===s.DRAW_FRAMEBUFFER&&(u[s.FRAMEBUFFER]=ot),V===s.FRAMEBUFFER&&(u[s.DRAW_FRAMEBUFFER]=ot),!0):!1}function Yt(V,ot){let it=g,yt=!1;if(V){it=f.get(ot),it===void 0&&(it=[],f.set(ot,it));let ft=V.textures;if(it.length!==ft.length||it[0]!==s.COLOR_ATTACHMENT0){for(let _t=0,zt=ft.length;_t<zt;_t++)it[_t]=s.COLOR_ATTACHMENT0+_t;it.length=ft.length,yt=!0}}else it[0]!==s.BACK&&(it[0]=s.BACK,yt=!0);yt&&s.drawBuffers(it)}function jt(V){return _!==V?(s.useProgram(V),_=V,!0):!1}let me={[ws]:s.FUNC_ADD,[wu]:s.FUNC_SUBTRACT,[Eu]:s.FUNC_REVERSE_SUBTRACT};me[Au]=s.MIN,me[Tu]=s.MAX;let Kt={[Cu]:s.ZERO,[Ru]:s.ONE,[Iu]:s.SRC_COLOR,[Tc]:s.SRC_ALPHA,[Bu]:s.SRC_ALPHA_SATURATE,[Du]:s.DST_COLOR,[Fu]:s.DST_ALPHA,[Pu]:s.ONE_MINUS_SRC_COLOR,[Cc]:s.ONE_MINUS_SRC_ALPHA,[Nu]:s.ONE_MINUS_DST_COLOR,[Lu]:s.ONE_MINUS_DST_ALPHA,[Uu]:s.CONSTANT_COLOR,[Ou]:s.ONE_MINUS_CONSTANT_COLOR,[zu]:s.CONSTANT_ALPHA,[ku]:s.ONE_MINUS_CONSTANT_ALPHA};function Fe(V,ot,it,yt,ft,_t,zt,Wt,mt,qt){if(V===Ss){p===!0&&(Ct(s.BLEND),p=!1);return}if(p===!1&&(Tt(s.BLEND),p=!0),V!==Su){if(V!==m||qt!==N){if((x!==ws||b!==ws)&&(s.blendEquation(s.FUNC_ADD),x=ws,b=ws),qt)switch(V){case lr:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case wc:s.blendFunc(s.ONE,s.ONE);break;case Ec:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case Ac:s.blendFuncSeparate(s.DST_COLOR,s.ONE_MINUS_SRC_ALPHA,s.ZERO,s.ONE);break;default:ee("WebGLState: Invalid blending: ",V);break}else switch(V){case lr:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case wc:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE,s.ONE,s.ONE);break;case Ec:ee("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Ac:ee("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:ee("WebGLState: Invalid blending: ",V);break}w=null,v=null,M=null,y=null,A.set(0,0,0),k=0,m=V,N=qt}return}ft=ft||ot,_t=_t||it,zt=zt||yt,(ot!==x||ft!==b)&&(s.blendEquationSeparate(me[ot],me[ft]),x=ot,b=ft),(it!==w||yt!==v||_t!==M||zt!==y)&&(s.blendFuncSeparate(Kt[it],Kt[yt],Kt[_t],Kt[zt]),w=it,v=yt,M=_t,y=zt),(Wt.equals(A)===!1||mt!==k)&&(s.blendColor(Wt.r,Wt.g,Wt.b,mt),A.copy(Wt),k=mt),m=V,N=!1}function ke(V,ot){V.side===mi?Ct(s.CULL_FACE):Tt(s.CULL_FACE);let it=V.side===ln;ot&&(it=!it),re(it),V.blending===lr&&V.transparent===!1?Fe(Ss):Fe(V.blending,V.blendEquation,V.blendSrc,V.blendDst,V.blendEquationAlpha,V.blendSrcAlpha,V.blendDstAlpha,V.blendColor,V.blendAlpha,V.premultipliedAlpha),o.setFunc(V.depthFunc),o.setTest(V.depthTest),o.setMask(V.depthWrite),r.setMask(V.colorWrite);let yt=V.stencilWrite;a.setTest(yt),yt&&(a.setMask(V.stencilWriteMask),a.setFunc(V.stencilFunc,V.stencilRef,V.stencilFuncMask),a.setOp(V.stencilFail,V.stencilZFail,V.stencilZPass)),_e(V.polygonOffset,V.polygonOffsetFactor,V.polygonOffsetUnits),V.alphaToCoverage===!0?Tt(s.SAMPLE_ALPHA_TO_COVERAGE):Ct(s.SAMPLE_ALPHA_TO_COVERAGE)}function re(V){F!==V&&(V?s.frontFace(s.CW):s.frontFace(s.CCW),F=V)}function Ae(V){V!==vu?(Tt(s.CULL_FACE),V!==U&&(V===Sc?s.cullFace(s.BACK):V===Mu?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):Ct(s.CULL_FACE),U=V}function Fn(V){V!==L&&(G&&s.lineWidth(V),L=V)}function _e(V,ot,it){V?(Tt(s.POLYGON_OFFSET_FILL),(C!==ot||B!==it)&&(C=ot,B=it,o.getReversed()&&(ot=-ot,it=-it),s.polygonOffset(ot,it))):Ct(s.POLYGON_OFFSET_FILL)}function Ce(V){V?Tt(s.SCISSOR_TEST):Ct(s.SCISSOR_TEST)}function _n(V){V===void 0&&(V=s.TEXTURE0+O-1),Z!==V&&(s.activeTexture(V),Z=V)}function An(V,ot,it){it===void 0&&(Z===null?it=s.TEXTURE0+O-1:it=Z);let yt=et[it];yt===void 0&&(yt={type:void 0,texture:void 0},et[it]=yt),(yt.type!==V||yt.texture!==ot)&&(Z!==it&&(s.activeTexture(it),Z=it),s.bindTexture(V,ot||Nt[V]),yt.type=V,yt.texture=ot)}function H(){let V=et[Z];V!==void 0&&V.type!==void 0&&(s.bindTexture(V.type,null),V.type=void 0,V.texture=void 0)}function un(){try{s.compressedTexImage2D(...arguments)}catch(V){ee("WebGLState:",V)}}function Ie(){try{s.compressedTexImage3D(...arguments)}catch(V){ee("WebGLState:",V)}}function Pe(){try{s.texSubImage2D(...arguments)}catch(V){ee("WebGLState:",V)}}function Et(){try{s.texSubImage3D(...arguments)}catch(V){ee("WebGLState:",V)}}function Ve(){try{s.compressedTexSubImage2D(...arguments)}catch(V){ee("WebGLState:",V)}}function $t(){try{s.compressedTexSubImage3D(...arguments)}catch(V){ee("WebGLState:",V)}}function ne(){try{s.texStorage2D(...arguments)}catch(V){ee("WebGLState:",V)}}function P(){try{s.texStorage3D(...arguments)}catch(V){ee("WebGLState:",V)}}function E(){try{s.texImage2D(...arguments)}catch(V){ee("WebGLState:",V)}}function $(){try{s.texImage3D(...arguments)}catch(V){ee("WebGLState:",V)}}function pt(V){return d[V]!==void 0?d[V]:s.getParameter(V)}function lt(V,ot){d[V]!==ot&&(s.pixelStorei(V,ot),d[V]=ot)}function vt(V){tt.equals(V)===!1&&(s.scissor(V.x,V.y,V.z,V.w),tt.copy(V))}function Mt(V){dt.equals(V)===!1&&(s.viewport(V.x,V.y,V.z,V.w),dt.copy(V))}function st(V,ot){let it=l.get(ot);it===void 0&&(it=new WeakMap,l.set(ot,it));let yt=it.get(V);yt===void 0&&(yt=s.getUniformBlockIndex(ot,V.name),s.uniformBlockBinding(ot,yt,yt),it.set(V,yt))}function rt(V,ot,it){let ft=l.get(ot).get(V);c[ft]!==it&&(s.bindBufferBase(s.UNIFORM_BUFFER,ft,it),c[ft]=it)}function bt(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),o.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),s.pixelStorei(s.PACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,!1),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,s.BROWSER_DEFAULT_WEBGL),s.pixelStorei(s.PACK_ROW_LENGTH,0),s.pixelStorei(s.PACK_SKIP_PIXELS,0),s.pixelStorei(s.PACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_ROW_LENGTH,0),s.pixelStorei(s.UNPACK_IMAGE_HEIGHT,0),s.pixelStorei(s.UNPACK_SKIP_PIXELS,0),s.pixelStorei(s.UNPACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_SKIP_IMAGES,0),h={},d={},Z=null,et={},u={},c={},f=new WeakMap,g=[],_=null,p=!1,m=null,x=null,w=null,v=null,b=null,M=null,y=null,A=new Zt(0,0,0),k=0,N=!1,F=null,U=null,L=null,C=null,B=null,tt.set(0,0,s.canvas.width,s.canvas.height),dt.set(0,0,s.canvas.width,s.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:Tt,disable:Ct,bindFramebuffer:Xt,drawBuffers:Yt,useProgram:jt,setBlending:Fe,setMaterial:ke,setFlipSided:re,setCullFace:Ae,setLineWidth:Fn,setPolygonOffset:_e,setScissorTest:Ce,activeTexture:_n,bindTexture:An,unbindTexture:H,compressedTexImage2D:un,compressedTexImage3D:Ie,texImage2D:E,texImage3D:$,pixelStorei:lt,getParameter:pt,updateUBOMapping:st,uniformBlockBinding:rt,texStorage2D:ne,texStorage3D:P,texSubImage2D:Pe,texSubImage3D:Et,compressedTexSubImage2D:Ve,compressedTexSubImage3D:$t,scissor:vt,viewport:Mt,reset:bt}}function ay(s,t,e,n,i,r,o){let a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new he,h=new WeakMap,d=new Set,u,f=new WeakMap,g=new Set,_=new FinalizationRegistry(P=>g.delete(P)),p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(P,E){return p?new OffscreenCanvas(P,E):Br("canvas")}function x(P,E,$){let pt=1,lt=ne(P);if((lt.width>$||lt.height>$)&&(pt=$/Math.max(lt.width,lt.height)),pt<1)if(typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&P instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&P instanceof ImageBitmap||typeof VideoFrame<"u"&&P instanceof VideoFrame){let vt=Math.floor(pt*lt.width),Mt=Math.floor(pt*lt.height);u===void 0&&(u=m(vt,Mt));let st=E?m(vt,Mt):u;return st.width=vt,st.height=Mt,st.getContext("2d").drawImage(P,0,0,vt,Mt),Qt("WebGLRenderer: Texture has been resized from ("+lt.width+"x"+lt.height+") to ("+vt+"x"+Mt+")."),st}else return"data"in P&&Qt("WebGLRenderer: Image in DataTexture is too big ("+lt.width+"x"+lt.height+")."),P;return P}function w(P){return P.generateMipmaps}function v(P){s.generateMipmap(P)}function b(P){return P.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:P.isWebGL3DRenderTarget?s.TEXTURE_3D:P.isWebGLArrayRenderTarget||P.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function M(P,E,$,pt,lt,vt=!1){if(P!==null){if(s[P]!==void 0)return s[P];Qt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+P+"'")}let Mt;pt&&(Mt=t.get("EXT_texture_norm16"),Mt||Qt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let st=E;if(E===s.RED&&($===s.FLOAT&&(st=s.R32F),$===s.HALF_FLOAT&&(st=s.R16F),$===s.UNSIGNED_BYTE&&(st=s.R8),$===s.UNSIGNED_SHORT&&Mt&&(st=Mt.R16_EXT),$===s.SHORT&&Mt&&(st=Mt.R16_SNORM_EXT)),E===s.RED_INTEGER&&($===s.UNSIGNED_BYTE&&(st=s.R8UI),$===s.UNSIGNED_SHORT&&(st=s.R16UI),$===s.UNSIGNED_INT&&(st=s.R32UI),$===s.BYTE&&(st=s.R8I),$===s.SHORT&&(st=s.R16I),$===s.INT&&(st=s.R32I)),E===s.RG&&($===s.FLOAT&&(st=s.RG32F),$===s.HALF_FLOAT&&(st=s.RG16F),$===s.UNSIGNED_BYTE&&(st=s.RG8),$===s.UNSIGNED_SHORT&&Mt&&(st=Mt.RG16_EXT),$===s.SHORT&&Mt&&(st=Mt.RG16_SNORM_EXT)),E===s.RG_INTEGER&&($===s.UNSIGNED_BYTE&&(st=s.RG8UI),$===s.UNSIGNED_SHORT&&(st=s.RG16UI),$===s.UNSIGNED_INT&&(st=s.RG32UI),$===s.BYTE&&(st=s.RG8I),$===s.SHORT&&(st=s.RG16I),$===s.INT&&(st=s.RG32I)),E===s.RGB_INTEGER&&($===s.UNSIGNED_BYTE&&(st=s.RGB8UI),$===s.UNSIGNED_SHORT&&(st=s.RGB16UI),$===s.UNSIGNED_INT&&(st=s.RGB32UI),$===s.BYTE&&(st=s.RGB8I),$===s.SHORT&&(st=s.RGB16I),$===s.INT&&(st=s.RGB32I)),E===s.RGBA_INTEGER&&($===s.UNSIGNED_BYTE&&(st=s.RGBA8UI),$===s.UNSIGNED_SHORT&&(st=s.RGBA16UI),$===s.UNSIGNED_INT&&(st=s.RGBA32UI),$===s.BYTE&&(st=s.RGBA8I),$===s.SHORT&&(st=s.RGBA16I),$===s.INT&&(st=s.RGBA32I)),E===s.RGB&&($===s.UNSIGNED_SHORT&&Mt&&(st=Mt.RGB16_EXT),$===s.SHORT&&Mt&&(st=Mt.RGB16_SNORM_EXT),$===s.UNSIGNED_INT_5_9_9_9_REV&&(st=s.RGB9_E5),$===s.UNSIGNED_INT_10F_11F_11F_REV&&(st=s.R11F_G11F_B10F)),E===s.RGBA){let rt=vt?Nr:pe.getTransfer(lt);$===s.FLOAT&&(st=s.RGBA32F),$===s.HALF_FLOAT&&(st=s.RGBA16F),$===s.UNSIGNED_BYTE&&(st=rt===we?s.SRGB8_ALPHA8:s.RGBA8),$===s.UNSIGNED_SHORT&&Mt&&(st=Mt.RGBA16_EXT),$===s.SHORT&&Mt&&(st=Mt.RGBA16_SNORM_EXT),$===s.UNSIGNED_SHORT_4_4_4_4&&(st=s.RGBA4),$===s.UNSIGNED_SHORT_5_5_5_1&&(st=s.RGB5_A1)}return(st===s.R16F||st===s.R32F||st===s.RG16F||st===s.RG32F||st===s.RGBA16F||st===s.RGBA32F)&&t.get("EXT_color_buffer_float"),st}function y(P,E){let $;return P?E===null||E===ni||E===As?$=s.DEPTH24_STENCIL8:E===ii?$=s.DEPTH32F_STENCIL8:E===hr&&($=s.DEPTH24_STENCIL8,Qt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):E===null||E===ni||E===As?$=s.DEPTH_COMPONENT24:E===ii?$=s.DEPTH_COMPONENT32F:E===hr&&($=s.DEPTH_COMPONENT16),$}function A(P,E){return w(P)===!0||P.isFramebufferTexture&&P.minFilter!==an&&P.minFilter!==bn?Math.log2(Math.max(E.width,E.height))+1:P.mipmaps.length>0?P.mipmaps.length:P.isCompressedTexture&&Array.isArray(P.image)?E.mipmaps.length:1}function k(P){let E=new WeakRef(P);n.get(P).__ref=E,g.add(E),_.register(P,E,E)}function N(P){let E=n.get(P).__ref;E!==void 0&&(g.delete(E),_.unregister(E))}function F(P){L(P.target)}function U(P){C(P.target)}function L(P){P.removeEventListener("dispose",F),N(P),O(P),P.isVideoTexture&&h.delete(P),P.isHTMLTexture&&d.delete(P)}function C(P){P.removeEventListener("dispose",U),N(P),Y(P)}function B(){for(let P of g){let E=P.deref();E!==void 0&&(E.isRenderTarget===!0?C(E):L(E))}g.clear(),d.clear()}function O(P){let E=n.get(P);if(E.__webglInit===void 0)return;let $=P.source,pt=f.get($);if(pt){let lt=pt[E.__cacheKey];lt.usedTimes--,lt.usedTimes===0&&G(P),Object.keys(pt).length===0&&f.delete($)}n.remove(P)}function G(P){let E=n.get(P);s.deleteTexture(E.__webglTexture);let $=P.source,pt=f.get($);delete pt[E.__cacheKey],o.memory.textures--}function Y(P){let E=n.get(P);E.__depthDisposeCallback&&E.__depthDisposeCallback();let $=P.depthTexture;if($&&$.renderTarget===P&&L($),P.isWebGLCubeRenderTarget)for(let lt=0;lt<6;lt++){if(Array.isArray(E.__webglFramebuffer[lt]))for(let vt=0;vt<E.__webglFramebuffer[lt].length;vt++)s.deleteFramebuffer(E.__webglFramebuffer[lt][vt]);else s.deleteFramebuffer(E.__webglFramebuffer[lt]);E.__webglDepthbuffer&&s.deleteRenderbuffer(E.__webglDepthbuffer[lt])}else{if(Array.isArray(E.__webglFramebuffer))for(let lt=0;lt<E.__webglFramebuffer.length;lt++)s.deleteFramebuffer(E.__webglFramebuffer[lt]);else s.deleteFramebuffer(E.__webglFramebuffer);if(E.__webglDepthbuffer&&s.deleteRenderbuffer(E.__webglDepthbuffer),E.__webglMultisampledFramebuffer&&s.deleteFramebuffer(E.__webglMultisampledFramebuffer),E.__webglColorRenderbuffer)for(let lt=0;lt<E.__webglColorRenderbuffer.length;lt++)E.__webglColorRenderbuffer[lt]&&s.deleteRenderbuffer(E.__webglColorRenderbuffer[lt]);E.__webglDepthRenderbuffer&&s.deleteRenderbuffer(E.__webglDepthRenderbuffer)}let pt=P.textures;for(let lt=0,vt=pt.length;lt<vt;lt++){let Mt=n.get(pt[lt]);Mt.__webglTexture&&(s.deleteTexture(Mt.__webglTexture),o.memory.textures--),n.remove(pt[lt])}n.remove(P)}let W=0;function Z(){W=0}function et(){return W}function K(P){W=P}function xt(){let P=W;return P>=i.maxTextures&&Qt("WebGLTextures: Trying to use "+(P+1)+" texture units while this GPU supports only "+i.maxTextures),W+=1,P}function tt(P){let E=[];return E.push(P.wrapS),E.push(P.wrapT),E.push(P.wrapR||0),E.push(P.magFilter),E.push(P.minFilter),E.push(P.anisotropy),E.push(P.internalFormat),E.push(P.format),E.push(P.type),E.push(P.generateMipmaps),E.push(P.mipmapsAutoUpdate),E.push(P.premultiplyAlpha),E.push(P.flipY),E.push(P.unpackAlignment),E.push(P.colorSpace),E.join()}function dt(P,E){let $=n.get(P);if(P.isVideoTexture&&Ve(P),P.isRenderTargetTexture===!1&&P.isExternalTexture!==!0&&P.version>0&&$.__version!==P.version){let pt=P.image;if(pt===null)Qt("WebGLRenderer: Texture marked for update but no image data found.");else if(pt.complete===!1)Qt("WebGLRenderer: Texture marked for update but image is incomplete");else{ke($,P,E);return}}else P.isExternalTexture&&($.__webglTexture=P.sourceTexture?P.sourceTexture:null);e.bindTexture(s.TEXTURE_2D,$.__webglTexture,s.TEXTURE0+E)}function Rt(P,E){let $=n.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&$.__version!==P.version){ke($,P,E);return}else P.isExternalTexture&&($.__webglTexture=P.sourceTexture?P.sourceTexture:null);e.bindTexture(s.TEXTURE_2D_ARRAY,$.__webglTexture,s.TEXTURE0+E)}function Nt(P,E){let $=n.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&$.__version!==P.version){ke($,P,E);return}e.bindTexture(s.TEXTURE_3D,$.__webglTexture,s.TEXTURE0+E)}function Tt(P,E){let $=n.get(P);if(P.version>0&&$.__version!==P.version){re($,P,E);return}e.bindTexture(s.TEXTURE_CUBE_MAP,$.__webglTexture,s.TEXTURE0+E)}let Ct={[oa]:s.REPEAT,[ui]:s.CLAMP_TO_EDGE,[aa]:s.MIRRORED_REPEAT},Xt={[an]:s.NEAREST,[Hu]:s.NEAREST_MIPMAP_NEAREST,[to]:s.NEAREST_MIPMAP_LINEAR,[bn]:s.LINEAR,[La]:s.LINEAR_MIPMAP_NEAREST,[Ui]:s.LINEAR_MIPMAP_LINEAR},Yt={[Yu]:s.NEVER,[Xc]:s.ALWAYS,[$u]:s.LESS,[Wc]:s.LEQUAL,[Ju]:s.EQUAL,[qc]:s.GEQUAL,[Zu]:s.GREATER,[ju]:s.NOTEQUAL};function jt(P,E){if(E.type===ii&&t.has("OES_texture_float_linear")===!1&&(E.magFilter===bn||E.magFilter===La||E.magFilter===to||E.magFilter===Ui||E.minFilter===bn||E.minFilter===La||E.minFilter===to||E.minFilter===Ui)&&Qt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),s.texParameteri(P,s.TEXTURE_WRAP_S,Ct[E.wrapS]),s.texParameteri(P,s.TEXTURE_WRAP_T,Ct[E.wrapT]),(P===s.TEXTURE_3D||P===s.TEXTURE_2D_ARRAY)&&s.texParameteri(P,s.TEXTURE_WRAP_R,Ct[E.wrapR]),s.texParameteri(P,s.TEXTURE_MAG_FILTER,Xt[E.magFilter]),s.texParameteri(P,s.TEXTURE_MIN_FILTER,Xt[E.minFilter]),E.compareFunction&&(s.texParameteri(P,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(P,s.TEXTURE_COMPARE_FUNC,Yt[E.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(E.magFilter===an||E.minFilter!==to&&E.minFilter!==Ui||E.type===ii&&t.has("OES_texture_float_linear")===!1)return;if(E.anisotropy>1||n.get(E).__currentAnisotropy){let $=t.get("EXT_texture_filter_anisotropic");s.texParameterf(P,$.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(E.anisotropy,i.getMaxAnisotropy())),n.get(E).__currentAnisotropy=E.anisotropy}}}function me(P,E){let $=!1;P.__webglInit===void 0&&(P.__webglInit=!0,E.addEventListener("dispose",F),k(E));let pt=E.source,lt=f.get(pt);lt===void 0&&(lt={},f.set(pt,lt));let vt=tt(E);if(vt!==P.__cacheKey){lt[vt]===void 0&&(lt[vt]={texture:s.createTexture(),usedTimes:0},o.memory.textures++,$=!0),lt[vt].usedTimes++;let Mt=lt[P.__cacheKey];Mt!==void 0&&(lt[P.__cacheKey].usedTimes--,Mt.usedTimes===0&&G(E)),P.__cacheKey=vt,P.__webglTexture=lt[vt].texture}return $}function Kt(P,E,$){return Math.floor(Math.floor(P/$)/E)}function Fe(P,E,$,pt){let vt=P.updateRanges;if(vt.length===0)e.texSubImage2D(s.TEXTURE_2D,0,0,0,E.width,E.height,$,pt,E.data);else{vt.sort((V,ot)=>V.start-ot.start);let Mt=0;for(let V=1;V<vt.length;V++){let ot=vt[Mt],it=vt[V],yt=ot.start+ot.count,ft=Kt(it.start,E.width,4),_t=Kt(ot.start,E.width,4);it.start<=yt+1&&ft===_t&&Kt(it.start+it.count-1,E.width,4)===ft?ot.count=Math.max(ot.count,it.start+it.count-ot.start):(++Mt,vt[Mt]=it)}vt.length=Mt+1;let st=e.getParameter(s.UNPACK_ROW_LENGTH),rt=e.getParameter(s.UNPACK_SKIP_PIXELS),bt=e.getParameter(s.UNPACK_SKIP_ROWS);e.pixelStorei(s.UNPACK_ROW_LENGTH,E.width);for(let V=0,ot=vt.length;V<ot;V++){let it=vt[V],yt=Math.floor(it.start/4),ft=Math.ceil(it.count/4),_t=yt%E.width,zt=Math.floor(yt/E.width),Wt=ft,mt=1;e.pixelStorei(s.UNPACK_SKIP_PIXELS,_t),e.pixelStorei(s.UNPACK_SKIP_ROWS,zt),e.texSubImage2D(s.TEXTURE_2D,0,_t,zt,Wt,mt,$,pt,E.data)}P.clearUpdateRanges(),e.pixelStorei(s.UNPACK_ROW_LENGTH,st),e.pixelStorei(s.UNPACK_SKIP_PIXELS,rt),e.pixelStorei(s.UNPACK_SKIP_ROWS,bt)}}function ke(P,E,$){let pt=s.TEXTURE_2D;(E.isDataArrayTexture||E.isCompressedArrayTexture)&&(pt=s.TEXTURE_2D_ARRAY),E.isData3DTexture&&(pt=s.TEXTURE_3D);let lt=me(P,E),vt=E.source;e.bindTexture(pt,P.__webglTexture,s.TEXTURE0+$);let Mt=n.get(vt);if(vt.version!==Mt.__version||lt===!0){if(e.activeTexture(s.TEXTURE0+$),(typeof ImageBitmap<"u"&&E.image instanceof ImageBitmap)===!1){let mt=pe.getPrimaries(pe.workingColorSpace),qt=E.colorSpace===zi?null:pe.getPrimaries(E.colorSpace),ae=E.colorSpace===zi||mt===qt?s.NONE:s.BROWSER_DEFAULT_WEBGL;e.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,E.flipY),e.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),e.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,ae)}e.pixelStorei(s.UNPACK_ALIGNMENT,E.unpackAlignment);let rt=x(E.image,!1,i.maxTextureSize);rt=$t(E,rt);let bt=r.convert(E.format,E.colorSpace),V=r.convert(E.type),ot=M(E.internalFormat,bt,V,E.normalized,E.colorSpace,E.isVideoTexture);jt(pt,E);let it,yt=E.mipmaps,ft=E.isVideoTexture!==!0,_t=Mt.__version===void 0||lt===!0,zt=vt.dataReady,Wt=A(E,rt);if(E.isDepthTexture)ot=y(E.format===Oi,E.type),_t&&(ft?e.texStorage2D(s.TEXTURE_2D,1,ot,rt.width,rt.height):e.texImage2D(s.TEXTURE_2D,0,ot,rt.width,rt.height,0,bt,V,null));else if(E.isDataTexture)if(yt.length>0){ft&&_t&&e.texStorage2D(s.TEXTURE_2D,Wt,ot,yt[0].width,yt[0].height);for(let mt=0,qt=yt.length;mt<qt;mt++)it=yt[mt],ft?zt&&e.texSubImage2D(s.TEXTURE_2D,mt,0,0,it.width,it.height,bt,V,it.data):e.texImage2D(s.TEXTURE_2D,mt,ot,it.width,it.height,0,bt,V,it.data);E.generateMipmaps=!1}else ft?(_t&&e.texStorage2D(s.TEXTURE_2D,Wt,ot,rt.width,rt.height),zt&&Fe(E,rt,bt,V)):e.texImage2D(s.TEXTURE_2D,0,ot,rt.width,rt.height,0,bt,V,rt.data);else if(E.isCompressedTexture)if(E.isCompressedArrayTexture){ft&&_t&&e.texStorage3D(s.TEXTURE_2D_ARRAY,Wt,ot,yt[0].width,yt[0].height,rt.depth);for(let mt=0,qt=yt.length;mt<qt;mt++)if(it=yt[mt],E.format!==ri)if(bt!==null)if(ft){if(zt)if(E.layerUpdates.size>0){let ae=Qc(it.width,it.height,E.format,E.type);for(let It of E.layerUpdates){let ge=it.data.subarray(It*ae/it.data.BYTES_PER_ELEMENT,(It+1)*ae/it.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,mt,0,0,It,it.width,it.height,1,bt,ge)}}else e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,mt,0,0,0,it.width,it.height,rt.depth,bt,it.data)}else e.compressedTexImage3D(s.TEXTURE_2D_ARRAY,mt,ot,it.width,it.height,rt.depth,0,it.data,0,0);else Qt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else ft?zt&&e.texSubImage3D(s.TEXTURE_2D_ARRAY,mt,0,0,0,it.width,it.height,rt.depth,bt,V,it.data):e.texImage3D(s.TEXTURE_2D_ARRAY,mt,ot,it.width,it.height,rt.depth,0,bt,V,it.data);E.layerUpdates.size>0&&E.clearLayerUpdates()}else{ft&&_t&&e.texStorage2D(s.TEXTURE_2D,Wt,ot,yt[0].width,yt[0].height);for(let mt=0,qt=yt.length;mt<qt;mt++)it=yt[mt],E.format!==ri?bt!==null?ft?zt&&e.compressedTexSubImage2D(s.TEXTURE_2D,mt,0,0,it.width,it.height,bt,it.data):e.compressedTexImage2D(s.TEXTURE_2D,mt,ot,it.width,it.height,0,it.data):Qt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):ft?zt&&e.texSubImage2D(s.TEXTURE_2D,mt,0,0,it.width,it.height,bt,V,it.data):e.texImage2D(s.TEXTURE_2D,mt,ot,it.width,it.height,0,bt,V,it.data)}else if(E.isDataArrayTexture)if(ft){if(_t&&e.texStorage3D(s.TEXTURE_2D_ARRAY,Wt,ot,rt.width,rt.height,rt.depth),zt)if(E.layerUpdates.size>0){let mt=Qc(rt.width,rt.height,E.format,E.type);for(let qt of E.layerUpdates){let ae=rt.data.subarray(qt*mt/rt.data.BYTES_PER_ELEMENT,(qt+1)*mt/rt.data.BYTES_PER_ELEMENT);e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,qt,rt.width,rt.height,1,bt,V,ae)}E.clearLayerUpdates()}else e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,rt.width,rt.height,rt.depth,bt,V,rt.data)}else e.texImage3D(s.TEXTURE_2D_ARRAY,0,ot,rt.width,rt.height,rt.depth,0,bt,V,rt.data);else if(E.isData3DTexture)ft?(_t&&e.texStorage3D(s.TEXTURE_3D,Wt,ot,rt.width,rt.height,rt.depth),zt&&e.texSubImage3D(s.TEXTURE_3D,0,0,0,0,rt.width,rt.height,rt.depth,bt,V,rt.data)):e.texImage3D(s.TEXTURE_3D,0,ot,rt.width,rt.height,rt.depth,0,bt,V,rt.data);else if(E.isFramebufferTexture){if(_t)if(ft)e.texStorage2D(s.TEXTURE_2D,Wt,ot,rt.width,rt.height);else{let mt=rt.width,qt=rt.height;for(let ae=0;ae<Wt;ae++)e.texImage2D(s.TEXTURE_2D,ae,ot,mt,qt,0,bt,V,null),mt>>=1,qt>>=1}}else if(E.isHTMLTexture){if("texElementImage2D"in s){let mt=s.canvas;if(mt.hasAttribute("layoutsubtree")||mt.setAttribute("layoutsubtree","true"),rt.parentNode!==mt){mt.appendChild(rt),d.add(E),mt.onpaint=qt=>{let ae=qt.changedElements;for(let It of d)ae.includes(It.image)&&(It.needsUpdate=!0)},mt.requestPaint();return}if(s.texElementImage2D.length===3)s.texElementImage2D(s.TEXTURE_2D,s.RGBA8,rt);else{let ae=s.RGBA,It=s.RGBA,ge=s.UNSIGNED_BYTE;s.texElementImage2D(s.TEXTURE_2D,0,ae,It,ge,rt)}s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE)}}else if(yt.length>0){if(ft&&_t){let mt=ne(yt[0]);e.texStorage2D(s.TEXTURE_2D,Wt,ot,mt.width,mt.height)}for(let mt=0,qt=yt.length;mt<qt;mt++)it=yt[mt],ft?zt&&e.texSubImage2D(s.TEXTURE_2D,mt,0,0,bt,V,it):e.texImage2D(s.TEXTURE_2D,mt,ot,bt,V,it);E.generateMipmaps=!1}else if(ft){if(_t){let mt=ne(rt);e.texStorage2D(s.TEXTURE_2D,Wt,ot,mt.width,mt.height)}zt&&e.texSubImage2D(s.TEXTURE_2D,0,0,0,bt,V,rt)}else e.texImage2D(s.TEXTURE_2D,0,ot,bt,V,rt);w(E)&&E.mipmapsAutoUpdate===!0&&v(pt),Mt.__version=vt.version,E.onUpdate&&E.onUpdate(E)}P.__version=E.version}function re(P,E,$){if(E.image.length!==6)return;let pt=me(P,E),lt=E.source;e.bindTexture(s.TEXTURE_CUBE_MAP,P.__webglTexture,s.TEXTURE0+$);let vt=n.get(lt);if(lt.version!==vt.__version||pt===!0){e.activeTexture(s.TEXTURE0+$);let Mt=pe.getPrimaries(pe.workingColorSpace),st=E.colorSpace===zi?null:pe.getPrimaries(E.colorSpace),rt=E.colorSpace===zi||Mt===st?s.NONE:s.BROWSER_DEFAULT_WEBGL;e.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,E.flipY),e.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),e.pixelStorei(s.UNPACK_ALIGNMENT,E.unpackAlignment),e.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,rt);let bt=E.isCompressedTexture||E.image[0].isCompressedTexture,V=E.image[0]&&E.image[0].isDataTexture,ot=[];for(let It=0;It<6;It++)!bt&&!V?ot[It]=x(E.image[It],!0,i.maxCubemapSize):ot[It]=V?E.image[It].image:E.image[It],ot[It]=$t(E,ot[It]);let it=ot[0],yt=r.convert(E.format,E.colorSpace),ft=r.convert(E.type),_t=M(E.internalFormat,yt,ft,E.normalized,E.colorSpace),zt=E.isVideoTexture!==!0,Wt=vt.__version===void 0||pt===!0,mt=lt.dataReady,qt=A(E,it);jt(s.TEXTURE_CUBE_MAP,E);let ae;if(E.isDepthTexture){if(_t=y(E.format===Oi,E.type),Wt)if(zt)e.texStorage2D(s.TEXTURE_CUBE_MAP,1,_t,it.width,it.height);else for(let It=0;It<6;It++)e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,0,_t,it.width,it.height,0,yt,ft,null)}else if(bt){zt&&Wt&&e.texStorage2D(s.TEXTURE_CUBE_MAP,qt,_t,it.width,it.height);for(let It=0;It<6;It++){ae=ot[It].mipmaps;for(let ge=0;ge<ae.length;ge++){let qe=ae[ge];E.format!==ri?yt!==null?zt?mt&&e.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,ge,0,0,qe.width,qe.height,yt,qe.data):e.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,ge,_t,qe.width,qe.height,0,qe.data):Qt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):zt?mt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,ge,0,0,qe.width,qe.height,yt,ft,qe.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,ge,_t,qe.width,qe.height,0,yt,ft,qe.data)}}}else{if(ae=E.mipmaps,zt&&Wt){ae.length>0&&qt++;let It=ne(ot[0]);e.texStorage2D(s.TEXTURE_CUBE_MAP,qt,_t,It.width,It.height)}for(let It=0;It<6;It++)if(V){zt?mt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,0,0,0,ot[It].width,ot[It].height,yt,ft,ot[It].data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,0,_t,ot[It].width,ot[It].height,0,yt,ft,ot[It].data);for(let ge=0;ge<ae.length;ge++){let li=ae[ge].image[It].image;zt?mt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,ge+1,0,0,li.width,li.height,yt,ft,li.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,ge+1,_t,li.width,li.height,0,yt,ft,li.data)}}else{zt?mt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,0,0,0,yt,ft,ot[It]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,0,_t,yt,ft,ot[It]);for(let ge=0;ge<ae.length;ge++){let qe=ae[ge];zt?mt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,ge+1,0,0,yt,ft,qe.image[It]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+It,ge+1,_t,yt,ft,qe.image[It])}}}w(E)&&E.mipmapsAutoUpdate===!0&&v(s.TEXTURE_CUBE_MAP),vt.__version=lt.version,E.onUpdate&&E.onUpdate(E)}P.__version=E.version}function Ae(P,E,$,pt,lt,vt){let Mt=r.convert($.format,$.colorSpace),st=r.convert($.type),rt=M($.internalFormat,Mt,st,$.normalized,$.colorSpace),bt=n.get(E),V=n.get($);if(V.__renderTarget=E,!bt.__hasExternalTextures){let ot=Math.max(1,E.width>>vt),it=Math.max(1,E.height>>vt);lt===s.TEXTURE_3D||lt===s.TEXTURE_2D_ARRAY?e.texImage3D(lt,vt,rt,ot,it,E.depth,0,Mt,st,null):e.texImage2D(lt,vt,rt,ot,it,0,Mt,st,null)}e.bindFramebuffer(s.FRAMEBUFFER,P),Et(E)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,pt,lt,V.__webglTexture,0,Pe(E)):(lt===s.TEXTURE_2D||lt>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&lt<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,pt,lt,V.__webglTexture,vt),e.bindFramebuffer(s.FRAMEBUFFER,null)}function Fn(P,E,$){if(s.bindRenderbuffer(s.RENDERBUFFER,P),E.depthBuffer){let pt=E.depthTexture,lt=pt&&pt.isDepthTexture?pt.type:null,vt=y(E.stencilBuffer,lt),Mt=E.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;Et(E)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Pe(E),vt,E.width,E.height):$?s.renderbufferStorageMultisample(s.RENDERBUFFER,Pe(E),vt,E.width,E.height):s.renderbufferStorage(s.RENDERBUFFER,vt,E.width,E.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,Mt,s.RENDERBUFFER,P)}else{let pt=E.textures;for(let lt=0;lt<pt.length;lt++){let vt=pt[lt],Mt=r.convert(vt.format,vt.colorSpace),st=r.convert(vt.type),rt=M(vt.internalFormat,Mt,st,vt.normalized,vt.colorSpace);Et(E)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Pe(E),rt,E.width,E.height):$?s.renderbufferStorageMultisample(s.RENDERBUFFER,Pe(E),rt,E.width,E.height):s.renderbufferStorage(s.RENDERBUFFER,rt,E.width,E.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function _e(P,E,$){let pt=E.isWebGLCubeRenderTarget===!0;if(e.bindFramebuffer(s.FRAMEBUFFER,P),!(E.depthTexture&&E.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let lt=n.get(E.depthTexture);lt.__renderTarget=E;let vt=pt?E.depthTexture.image[0]:E.depthTexture.image;(!lt.__webglTexture||vt.width!==E.width||vt.height!==E.height)&&(vt.width=E.width,vt.height=E.height,E.depthTexture.needsUpdate=!0),pt?Tt(E.depthTexture,0):dt(E.depthTexture,0);let Mt=lt.__webglTexture,st=Pe(E),rt=pt?s.TEXTURE_CUBE_MAP_POSITIVE_X+$:s.TEXTURE_2D,bt=E.depthTexture.format===Oi?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;if(E.depthTexture.format===Pi)Et(E)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,bt,rt,Mt,0,st):s.framebufferTexture2D(s.FRAMEBUFFER,bt,rt,Mt,0);else if(E.depthTexture.format===Oi)Et(E)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,bt,rt,Mt,0,st):s.framebufferTexture2D(s.FRAMEBUFFER,bt,rt,Mt,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Ce(P){let E=n.get(P),$=P.isWebGLCubeRenderTarget===!0;if(E.__boundDepthTexture!==P.depthTexture){let pt=P.depthTexture;if(E.__depthDisposeCallback&&E.__depthDisposeCallback(),pt){let lt=()=>{delete E.__boundDepthTexture,delete E.__depthDisposeCallback,pt.removeEventListener("dispose",lt)};pt.addEventListener("dispose",lt),E.__depthDisposeCallback=lt}E.__boundDepthTexture=pt}if(P.depthTexture&&!E.__autoAllocateDepthBuffer)if($)for(let pt=0;pt<6;pt++)_e(E.__webglFramebuffer[pt],P,pt);else P.texture.mipmaps.length>0?_e(E.__webglFramebuffer[0],P,0):_e(E.__webglFramebuffer,P,0);else if($){E.__webglDepthbuffer=[];for(let pt=0;pt<6;pt++)if(e.bindFramebuffer(s.FRAMEBUFFER,E.__webglFramebuffer[pt]),E.__webglDepthbuffer[pt]===void 0)E.__webglDepthbuffer[pt]=s.createRenderbuffer(),Fn(E.__webglDepthbuffer[pt],P,!1);else{let lt=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,vt=E.__webglDepthbuffer[pt];s.bindRenderbuffer(s.RENDERBUFFER,vt),s.framebufferRenderbuffer(s.FRAMEBUFFER,lt,s.RENDERBUFFER,vt)}}else if(P.texture.mipmaps.length>0?e.bindFramebuffer(s.FRAMEBUFFER,E.__webglFramebuffer[0]):e.bindFramebuffer(s.FRAMEBUFFER,E.__webglFramebuffer),E.__webglDepthbuffer===void 0)E.__webglDepthbuffer=s.createRenderbuffer(),Fn(E.__webglDepthbuffer,P,!1);else{let lt=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,vt=E.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,vt),s.framebufferRenderbuffer(s.FRAMEBUFFER,lt,s.RENDERBUFFER,vt)}e.bindFramebuffer(s.FRAMEBUFFER,null)}function _n(P,E,$){let pt=n.get(P);E!==void 0&&Ae(pt.__webglFramebuffer,P,P.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),$!==void 0&&Ce(P)}function An(P){let E=P.texture,$=n.get(P),pt=n.get(E);P.addEventListener("dispose",U),k(P);let lt=P.textures,vt=P.isWebGLCubeRenderTarget===!0,Mt=lt.length>1;if(Mt||(pt.__webglTexture===void 0&&(pt.__webglTexture=s.createTexture()),pt.__version=E.version,o.memory.textures++),vt){$.__webglFramebuffer=[];for(let st=0;st<6;st++)if(E.mipmaps.length>0){$.__webglFramebuffer[st]=[];for(let rt=0;rt<E.mipmaps.length;rt++)$.__webglFramebuffer[st][rt]=s.createFramebuffer()}else $.__webglFramebuffer[st]=s.createFramebuffer()}else{if(E.mipmaps.length>0){$.__webglFramebuffer=[];for(let st=0;st<E.mipmaps.length;st++)$.__webglFramebuffer[st]=s.createFramebuffer()}else $.__webglFramebuffer=s.createFramebuffer();if(Mt)for(let st=0,rt=lt.length;st<rt;st++){let bt=n.get(lt[st]);bt.__webglTexture===void 0&&(bt.__webglTexture=s.createTexture(),o.memory.textures++)}if(P.samples>0&&Et(P)===!1){$.__webglMultisampledFramebuffer=s.createFramebuffer(),$.__webglColorRenderbuffer=[],e.bindFramebuffer(s.FRAMEBUFFER,$.__webglMultisampledFramebuffer);for(let st=0;st<lt.length;st++){let rt=lt[st];$.__webglColorRenderbuffer[st]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,$.__webglColorRenderbuffer[st]);let bt=r.convert(rt.format,rt.colorSpace),V=r.convert(rt.type),ot=M(rt.internalFormat,bt,V,rt.normalized,rt.colorSpace,P.isXRRenderTarget===!0),it=Pe(P);s.renderbufferStorageMultisample(s.RENDERBUFFER,it,ot,P.width,P.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+st,s.RENDERBUFFER,$.__webglColorRenderbuffer[st])}s.bindRenderbuffer(s.RENDERBUFFER,null),P.depthBuffer&&($.__webglDepthRenderbuffer=s.createRenderbuffer(),Fn($.__webglDepthRenderbuffer,P,!0)),e.bindFramebuffer(s.FRAMEBUFFER,null)}}if(vt){e.bindTexture(s.TEXTURE_CUBE_MAP,pt.__webglTexture),jt(s.TEXTURE_CUBE_MAP,E);for(let st=0;st<6;st++)if(E.mipmaps.length>0)for(let rt=0;rt<E.mipmaps.length;rt++)Ae($.__webglFramebuffer[st][rt],P,E,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+st,rt);else Ae($.__webglFramebuffer[st],P,E,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+st,0);w(E)?v(s.TEXTURE_CUBE_MAP):E.mipmaps.length>0&&s.texParameteri(s.TEXTURE_CUBE_MAP,s.TEXTURE_MAX_LEVEL,E.mipmaps.length-1),e.unbindTexture()}else if(Mt){for(let st=0,rt=lt.length;st<rt;st++){let bt=lt[st],V=n.get(bt),ot=s.TEXTURE_2D;(P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(ot=P.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(ot,V.__webglTexture),jt(ot,bt),Ae($.__webglFramebuffer,P,bt,s.COLOR_ATTACHMENT0+st,ot,0),w(bt)&&v(ot)}e.unbindTexture()}else{let st=s.TEXTURE_2D;if((P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(st=P.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(st,pt.__webglTexture),jt(st,E),E.mipmaps.length>0)for(let rt=0;rt<E.mipmaps.length;rt++)Ae($.__webglFramebuffer[rt],P,E,s.COLOR_ATTACHMENT0,st,rt);else Ae($.__webglFramebuffer,P,E,s.COLOR_ATTACHMENT0,st,0);w(E)?v(st):E.mipmaps.length>0&&s.texParameteri(st,s.TEXTURE_MAX_LEVEL,E.mipmaps.length-1),e.unbindTexture()}P.depthBuffer&&Ce(P)}function H(P){let E=P.textures;for(let $=0,pt=E.length;$<pt;$++){let lt=E[$];if(w(lt)&&lt.mipmapsAutoUpdate===!0){let vt=b(P),Mt=n.get(lt).__webglTexture;e.bindTexture(vt,Mt),v(vt),e.unbindTexture()}}}let un=[];function Ie(P){if(P.samples>0){if(Et(P)===!1){let E=P.textures,$=P.width,pt=P.height,lt=s.COLOR_BUFFER_BIT,vt=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,Mt=n.get(P),st=E.length>1;if(st)for(let bt=0;bt<E.length;bt++)e.bindFramebuffer(s.FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+bt,s.RENDERBUFFER,null),e.bindFramebuffer(s.FRAMEBUFFER,Mt.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+bt,s.TEXTURE_2D,null,0);e.bindFramebuffer(s.READ_FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),P.texture.mipmaps.length>0?e.bindFramebuffer(s.DRAW_FRAMEBUFFER,Mt.__webglFramebuffer[0]):e.bindFramebuffer(s.DRAW_FRAMEBUFFER,Mt.__webglFramebuffer);for(let bt=0;bt<E.length;bt++){if(P.resolveDepthBuffer&&(P.depthBuffer&&(lt|=s.DEPTH_BUFFER_BIT),P.stencilBuffer&&P.resolveStencilBuffer&&(lt|=s.STENCIL_BUFFER_BIT)),st){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,Mt.__webglColorRenderbuffer[bt]);let V=n.get(E[bt]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,V,0)}s.blitFramebuffer(0,0,$,pt,0,0,$,pt,lt,s.NEAREST),c===!0&&(un.length=0,un.push(s.COLOR_ATTACHMENT0+bt),P.depthBuffer&&P.storeMultisampledDepthBuffer===!1&&un.push(vt),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,un))}if(e.bindFramebuffer(s.READ_FRAMEBUFFER,null),e.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),st)for(let bt=0;bt<E.length;bt++){e.bindFramebuffer(s.FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+bt,s.RENDERBUFFER,Mt.__webglColorRenderbuffer[bt]);let V=n.get(E[bt]).__webglTexture;e.bindFramebuffer(s.FRAMEBUFFER,Mt.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+bt,s.TEXTURE_2D,V,0)}e.bindFramebuffer(s.DRAW_FRAMEBUFFER,Mt.__webglMultisampledFramebuffer)}else if(P.depthBuffer&&P.storeMultisampledDepthBuffer===!1&&c){let E=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[E])}}}function Pe(P){return Math.min(i.maxSamples,P.samples)}function Et(P){let E=n.get(P);return P.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&E.__useRenderToTexture!==!1}function Ve(P){let E=o.render.frame;h.get(P)!==E&&(h.set(P,E),P.update())}function $t(P,E){let $=P.colorSpace,pt=P.format,lt=P.type;return P.isCompressedTexture===!0||P.isVideoTexture===!0||$!==Dr&&$!==zi&&(pe.getTransfer($)===we?(pt!==ri||lt!==In)&&Qt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):ee("WebGLTextures: Unsupported texture color space:",$)),E}function ne(P){return typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement?(l.width=P.naturalWidth||P.width,l.height=P.naturalHeight||P.height):typeof VideoFrame<"u"&&P instanceof VideoFrame?(l.width=P.displayWidth,l.height=P.displayHeight):(l.width=P.width,l.height=P.height),l}this.allocateTextureUnit=xt,this.resetTextureUnits=Z,this.getTextureUnits=et,this.setTextureUnits=K,this.setTexture2D=dt,this.setTexture2DArray=Rt,this.setTexture3D=Nt,this.setTextureCube=Tt,this.rebindTextures=_n,this.setupRenderTarget=An,this.updateRenderTargetMipmap=H,this.updateMultisampleRenderTarget=Ie,this.setupDepthRenderbuffer=Ce,this.setupFrameBufferTexture=Ae,this.useMultisampledRTT=Et,this.dispose=B}function ly(s,t){function e(n,i=zi){let r,o=pe.getTransfer(i);if(n===In)return s.UNSIGNED_BYTE;if(n===Na)return s.UNSIGNED_SHORT_4_4_4_4;if(n===Ba)return s.UNSIGNED_SHORT_5_5_5_1;if(n===zc)return s.UNSIGNED_INT_5_9_9_9_REV;if(n===kc)return s.UNSIGNED_INT_10F_11F_11F_REV;if(n===Uc)return s.BYTE;if(n===Oc)return s.SHORT;if(n===hr)return s.UNSIGNED_SHORT;if(n===Da)return s.INT;if(n===ni)return s.UNSIGNED_INT;if(n===ii)return s.FLOAT;if(n===si)return s.HALF_FLOAT;if(n===Vc)return s.ALPHA;if(n===Gc)return s.RGB;if(n===ri)return s.RGBA;if(n===Pi)return s.DEPTH_COMPONENT;if(n===Oi)return s.DEPTH_STENCIL;if(n===Hc)return s.RED;if(n===Ua)return s.RED_INTEGER;if(n===ls)return s.RG;if(n===Oa)return s.RG_INTEGER;if(n===za)return s.RGBA_INTEGER;if(n===eo||n===no||n===io||n===so)if(o===we)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===eo)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===no)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===io)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===so)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===eo)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===no)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===io)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===so)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===ka||n===Va||n===Ga||n===Ha)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===ka)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Va)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Ga)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Ha)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Wa||n===qa||n===Xa||n===Ya||n===$a||n===ro||n===Ja)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Wa||n===qa)return o===we?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Xa)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Ya)return r.COMPRESSED_R11_EAC;if(n===$a)return r.COMPRESSED_SIGNED_R11_EAC;if(n===ro)return r.COMPRESSED_RG11_EAC;if(n===Ja)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Za||n===ja||n===Ka||n===Qa||n===tl||n===el||n===nl||n===il||n===sl||n===rl||n===ol||n===al||n===ll||n===cl)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Za)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===ja)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Ka)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Qa)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===tl)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===el)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===nl)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===il)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===sl)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===rl)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===ol)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===al)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===ll)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===cl)return o===we?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===hl||n===ul||n===dl)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===hl)return o===we?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===ul)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===dl)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===fl||n===pl||n===oo||n===ml)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===fl)return r.COMPRESSED_RED_RGTC1_EXT;if(n===pl)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===oo)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===ml)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===As?s.UNSIGNED_INT_24_8:s[n]!==void 0?s[n]:null}return{convert:e}}var cy=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,hy=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,fh=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new Hr(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new pi({vertexShader:cy,fragmentShader:hy,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Ze(new Bi(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},ph=class extends fi{constructor(t,e){super();let n=this,i=null,r=1,o=null,a="local-floor",c=1,l=null,h=null,d=null,u=null,f=null,g=null,_=typeof XRWebGLBinding<"u",p=new fh,m={},x=e.getContextAttributes(),w=null,v=null,b=[],M=[],y=new he,A=null,k=null,N=new Mn;N.viewport=new Ue;let F=new Mn;F.viewport=new Ue;let U=[N,F],L=new Ra,C=null,B=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(tt){let dt=b[tt];return dt===void 0&&(dt=new nr,b[tt]=dt),dt.getTargetRaySpace()},this.getControllerGrip=function(tt){let dt=b[tt];return dt===void 0&&(dt=new nr,b[tt]=dt),dt.getGripSpace()},this.getHand=function(tt){let dt=b[tt];return dt===void 0&&(dt=new nr,b[tt]=dt),dt.getHandSpace()};function O(tt){let dt=M.indexOf(tt.inputSource);if(dt===-1)return;let Rt=b[dt];Rt!==void 0&&(Rt.update(tt.inputSource,tt.frame,l||o),Rt.dispatchEvent({type:tt.type,data:tt.inputSource}))}function G(){i.removeEventListener("select",O),i.removeEventListener("selectstart",O),i.removeEventListener("selectend",O),i.removeEventListener("squeeze",O),i.removeEventListener("squeezestart",O),i.removeEventListener("squeezeend",O),i.removeEventListener("end",G),i.removeEventListener("inputsourceschange",Y);for(let tt=0;tt<b.length;tt++){let dt=M[tt];dt!==null&&(M[tt]=null,b[tt].disconnect(dt))}C=null,B=null,p.reset();for(let tt in m)delete m[tt];if(t.setRenderTarget(w),f=null,u=null,d=null,i=null,v=null,xt.stop(),n.isPresenting=!1,t.setPixelRatio(A),t.setSize(y.width,y.height,!1),k!==null){let tt=k.camera;tt.fov=k.fov,tt.zoom=k.zoom,tt.updateProjectionMatrix(),k=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(tt){r=tt,n.isPresenting===!0&&Qt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(tt){a=tt,n.isPresenting===!0&&Qt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function(tt){l=tt},this.getBaseLayer=function(){return u!==null?u:f},this.getBinding=function(){return d===null&&_&&(d=new XRWebGLBinding(i,e)),d},this.getFrame=function(){return g},this.getSession=function(){return i},this.setSession=async function(tt){if(i=tt,i!==null){if(w=t.getRenderTarget(),i.addEventListener("select",O),i.addEventListener("selectstart",O),i.addEventListener("selectend",O),i.addEventListener("squeeze",O),i.addEventListener("squeezestart",O),i.addEventListener("squeezeend",O),i.addEventListener("end",G),i.addEventListener("inputsourceschange",Y),x.xrCompatible!==!0&&await e.makeXRCompatible(),A=t.getPixelRatio(),t.getSize(y),_&&"createProjectionLayer"in XRWebGLBinding.prototype){let Rt=null,Nt=null,Tt=null;x.depth&&(Tt=x.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,Rt=x.stencil?Oi:Pi,Nt=x.stencil?As:ni);let Ct={colorFormat:e.RGBA8,depthFormat:Tt,scaleFactor:r};d=this.getBinding(),u=d.createProjectionLayer(Ct),i.updateRenderState({layers:[u]}),t.setPixelRatio(1),t.setSize(u.textureWidth,u.textureHeight,!1),v=new Bn(u.textureWidth,u.textureHeight,{format:ri,type:In,depthTexture:new Ni(u.textureWidth,u.textureHeight,Nt,void 0,void 0,void 0,void 0,void 0,void 0,Rt),stencilBuffer:x.stencil,colorSpace:t.outputColorSpace,samples:x.antialias?4:0,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}else{let Rt={antialias:x.antialias,alpha:!0,depth:x.depth,stencil:x.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(i,e,Rt),i.updateRenderState({baseLayer:f}),t.setPixelRatio(1),t.setSize(f.framebufferWidth,f.framebufferHeight,!1),v=new Bn(f.framebufferWidth,f.framebufferHeight,{format:ri,type:In,colorSpace:t.outputColorSpace,stencilBuffer:x.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}v.isXRRenderTarget=!0,this.setFoveation(c),l=null,o=await i.requestReferenceSpace(a),xt.setContext(i),xt.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return p.getDepthTexture()};function Y(tt){for(let dt=0;dt<tt.removed.length;dt++){let Rt=tt.removed[dt],Nt=M.indexOf(Rt);Nt>=0&&(M[Nt]=null,b[Nt].disconnect(Rt))}for(let dt=0;dt<tt.added.length;dt++){let Rt=tt.added[dt],Nt=M.indexOf(Rt);if(Nt===-1){for(let Ct=0;Ct<b.length;Ct++)if(Ct>=M.length){M.push(Rt),Nt=Ct;break}else if(M[Ct]===null){M[Ct]=Rt,Nt=Ct;break}if(Nt===-1)break}let Tt=b[Nt];Tt&&Tt.connect(Rt)}}function W(tt,dt){dt===null?tt.matrixWorld.copy(tt.matrix):tt.matrixWorld.multiplyMatrices(dt.matrixWorld,tt.matrix),tt.matrixWorldInverse.copy(tt.matrixWorld).invert()}this.updateCamera=function(tt){if(i===null)return;let dt=tt.near,Rt=tt.far;p.texture!==null&&(p.depthNear>0&&(dt=p.depthNear),p.depthFar>0&&(Rt=p.depthFar)),L.near=F.near=N.near=dt,L.far=F.far=N.far=Rt,(C!==L.near||B!==L.far)&&(i.updateRenderState({depthNear:L.near,depthFar:L.far}),C=L.near,B=L.far),L.layers.mask=tt.layers.mask|6,N.layers.mask=L.layers.mask&-5,F.layers.mask=L.layers.mask&-3;let Nt=tt.parent,Tt=L.cameras;W(L,Nt);for(let Ct=0;Ct<Tt.length;Ct++)W(Tt[Ct],Nt);L.projectionMatrix.copy(N.projectionMatrix),L.projectionMatrixInverse.copy(N.projectionMatrixInverse),k===null&&tt.isPerspectiveCamera&&(k={camera:tt,fov:tt.fov,zoom:tt.zoom}),Z(tt,L,Nt)};function Z(tt,dt,Rt){Rt===null?tt.matrix.copy(dt.matrixWorld):(tt.matrix.copy(Rt.matrixWorld),tt.matrix.invert(),tt.matrix.multiply(dt.matrixWorld)),tt.matrix.decompose(tt.position,tt.quaternion,tt.scale),tt.updateMatrixWorld(!0),tt.projectionMatrix.copy(dt.projectionMatrix),tt.projectionMatrixInverse.copy(dt.projectionMatrixInverse),tt.isPerspectiveCamera&&(tt.fov=ca*2*Math.atan(1/tt.projectionMatrix.elements[5]),tt.zoom=1)}this.getCamera=function(){return L},this.getFoveation=function(){if(!(u===null&&f===null))return c},this.setFoveation=function(tt){c=tt,u!==null&&(u.fixedFoveation=tt),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=tt)},this.hasDepthSensing=function(){return p.texture!==null},this.getDepthSensingMesh=function(){return p.getMesh(L)},this.getCameraTexture=function(tt){return m[tt]};let et=null;function K(tt,dt){if(h=dt.getViewerPose(l||o),g=dt,h!==null){let Rt=h.views;f!==null&&(t.setRenderTargetFramebuffer(v,f.framebuffer),t.setRenderTarget(v));let Nt=!1;Rt.length!==L.cameras.length&&(L.cameras.length=0,Nt=!0);for(let Yt=0;Yt<Rt.length;Yt++){let jt=Rt[Yt],me=null;if(f!==null)me=f.getViewport(jt);else{let Fe=d.getViewSubImage(u,jt);me=Fe.viewport,Yt===0&&(t.setRenderTargetTextures(v,Fe.colorTexture,Fe.depthStencilTexture),t.setRenderTarget(v))}let Kt=U[Yt];Kt===void 0&&(Kt=new Mn,Kt.layers.enable(Yt),Kt.viewport=new Ue,U[Yt]=Kt),Kt.matrix.fromArray(jt.transform.matrix),Kt.matrix.decompose(Kt.position,Kt.quaternion,Kt.scale),Kt.projectionMatrix.fromArray(jt.projectionMatrix),Kt.projectionMatrixInverse.copy(Kt.projectionMatrix).invert(),Kt.viewport.set(me.x,me.y,me.width,me.height),Yt===0&&(L.matrix.copy(Kt.matrix),L.matrix.decompose(L.position,L.quaternion,L.scale)),Nt===!0&&L.cameras.push(Kt)}let Tt=i.enabledFeatures;if(Tt&&Tt.includes("depth-sensing")&&i.depthUsage=="gpu-optimized"&&_){d=n.getBinding();let Yt=d.getDepthInformation(Rt[0]);Yt&&Yt.isValid&&Yt.texture&&p.init(Yt,i.renderState)}if(Tt&&Tt.includes("camera-access")&&_){t.state.unbindTexture(),d=n.getBinding();for(let Yt=0;Yt<Rt.length;Yt++){let jt=Rt[Yt].camera;if(jt){let me=m[jt];me||(me=new Hr,m[jt]=me);let Kt=d.getCameraImage(jt);me.sourceTexture=Kt}}}}for(let Rt=0;Rt<b.length;Rt++){let Nt=M[Rt],Tt=b[Rt];Nt!==null&&Tt!==void 0&&Tt.update(Nt,dt,l||o)}et&&et(tt,dt),dt.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:dt}),g=null}let xt=new Rd;xt.setAnimationLoop(K),this.setAnimationLoop=function(tt){et=tt},this.dispose=function(){}}},uy=new Re,zd=new se;zd.set(-1,0,0,0,1,0,0,0,1);function dy(s,t){function e(p,m){p.matrixAutoUpdate===!0&&p.updateMatrix(),m.value.copy(p.matrix)}function n(p,m){m.color.getRGB(p.fogColor.value,Zc(s)),m.isFog?(p.fogNear.value=m.near,p.fogFar.value=m.far):m.isFogExp2&&(p.fogDensity.value=m.density)}function i(p,m,x,w,v){m.isNodeMaterial?m.uniformsNeedUpdate=!1:m.isMeshBasicMaterial?r(p,m):m.isMeshLambertMaterial?(r(p,m),m.envMap&&(p.envMapIntensity.value=m.envMapIntensity)):m.isMeshToonMaterial?(r(p,m),d(p,m)):m.isMeshPhongMaterial?(r(p,m),h(p,m),m.envMap&&(p.envMapIntensity.value=m.envMapIntensity)):m.isMeshStandardMaterial?(r(p,m),u(p,m),m.isMeshPhysicalMaterial&&f(p,m,v)):m.isMeshMatcapMaterial?(r(p,m),g(p,m)):m.isMeshDepthMaterial?r(p,m):m.isMeshDistanceMaterial?(r(p,m),_(p,m)):m.isMeshNormalMaterial?r(p,m):m.isLineBasicMaterial?(o(p,m),m.isLineDashedMaterial&&a(p,m)):m.isPointsMaterial?c(p,m,x,w):m.isSpriteMaterial?l(p,m):m.isShadowMaterial?(p.color.value.copy(m.color),p.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function r(p,m){p.opacity.value=m.opacity,m.color&&p.diffuse.value.copy(m.color),m.emissive&&p.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(p.map.value=m.map,e(m.map,p.mapTransform)),m.alphaMap&&(p.alphaMap.value=m.alphaMap,e(m.alphaMap,p.alphaMapTransform)),m.bumpMap&&(p.bumpMap.value=m.bumpMap,e(m.bumpMap,p.bumpMapTransform),p.bumpScale.value=m.bumpScale,m.side===ln&&(p.bumpScale.value*=-1)),m.normalMap&&(p.normalMap.value=m.normalMap,e(m.normalMap,p.normalMapTransform),p.normalScale.value.copy(m.normalScale),m.side===ln&&p.normalScale.value.negate()),m.displacementMap&&(p.displacementMap.value=m.displacementMap,e(m.displacementMap,p.displacementMapTransform),p.displacementScale.value=m.displacementScale,p.displacementBias.value=m.displacementBias),m.emissiveMap&&(p.emissiveMap.value=m.emissiveMap,e(m.emissiveMap,p.emissiveMapTransform)),m.specularMap&&(p.specularMap.value=m.specularMap,e(m.specularMap,p.specularMapTransform)),m.alphaTest>0&&(p.alphaTest.value=m.alphaTest);let x=t.get(m),w=x.envMap,v=x.envMapRotation;w&&(p.envMap.value=w,p.envMapRotation.value.setFromMatrix4(uy.makeRotationFromEuler(v)).transpose(),w.isCubeTexture&&w.isRenderTargetTexture===!1&&p.envMapRotation.value.premultiply(zd),p.reflectivity.value=m.reflectivity,p.ior.value=m.ior,p.refractionRatio.value=m.refractionRatio),m.lightMap&&(p.lightMap.value=m.lightMap,p.lightMapIntensity.value=m.lightMapIntensity,e(m.lightMap,p.lightMapTransform)),m.aoMap&&(p.aoMap.value=m.aoMap,p.aoMapIntensity.value=m.aoMapIntensity,e(m.aoMap,p.aoMapTransform))}function o(p,m){p.diffuse.value.copy(m.color),p.opacity.value=m.opacity,m.map&&(p.map.value=m.map,e(m.map,p.mapTransform))}function a(p,m){p.dashSize.value=m.dashSize,p.totalSize.value=m.dashSize+m.gapSize,p.scale.value=m.scale}function c(p,m,x,w){p.diffuse.value.copy(m.color),p.opacity.value=m.opacity,p.size.value=m.size*x,p.scale.value=w*.5,m.map&&(p.map.value=m.map,e(m.map,p.uvTransform)),m.alphaMap&&(p.alphaMap.value=m.alphaMap,e(m.alphaMap,p.alphaMapTransform)),m.alphaTest>0&&(p.alphaTest.value=m.alphaTest)}function l(p,m){p.diffuse.value.copy(m.color),p.opacity.value=m.opacity,p.rotation.value=m.rotation,m.map&&(p.map.value=m.map,e(m.map,p.mapTransform)),m.alphaMap&&(p.alphaMap.value=m.alphaMap,e(m.alphaMap,p.alphaMapTransform)),m.alphaTest>0&&(p.alphaTest.value=m.alphaTest)}function h(p,m){p.specular.value.copy(m.specular),p.shininess.value=Math.max(m.shininess,1e-4)}function d(p,m){m.gradientMap&&(p.gradientMap.value=m.gradientMap)}function u(p,m){p.metalness.value=m.metalness,m.metalnessMap&&(p.metalnessMap.value=m.metalnessMap,e(m.metalnessMap,p.metalnessMapTransform)),p.roughness.value=m.roughness,m.roughnessMap&&(p.roughnessMap.value=m.roughnessMap,e(m.roughnessMap,p.roughnessMapTransform)),m.envMap&&(p.envMapIntensity.value=m.envMapIntensity)}function f(p,m,x){p.ior.value=m.ior,m.diffuseRoughness>0&&(p.diffuseRoughness.value=m.diffuseRoughness,m.diffuseRoughnessMap&&(p.diffuseRoughnessMap.value=m.diffuseRoughnessMap,e(m.diffuseRoughnessMap,p.diffuseRoughnessMapTransform))),m.sheen>0&&(p.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),p.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(p.sheenColorMap.value=m.sheenColorMap,e(m.sheenColorMap,p.sheenColorMapTransform)),m.sheenRoughnessMap&&(p.sheenRoughnessMap.value=m.sheenRoughnessMap,e(m.sheenRoughnessMap,p.sheenRoughnessMapTransform))),m.clearcoat>0&&(p.clearcoat.value=m.clearcoat,p.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(p.clearcoatMap.value=m.clearcoatMap,e(m.clearcoatMap,p.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(p.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,e(m.clearcoatRoughnessMap,p.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(p.clearcoatNormalMap.value=m.clearcoatNormalMap,e(m.clearcoatNormalMap,p.clearcoatNormalMapTransform),p.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===ln&&p.clearcoatNormalScale.value.negate())),m.dispersion>0&&(p.dispersion.value=m.dispersion),m.retroreflectivity>0&&(p.retroreflectivity.value=m.retroreflectivity),m.iridescence>0&&(p.iridescence.value=m.iridescence,p.iridescenceIOR.value=m.iridescenceIOR,p.iridescenceThicknessMinimum.value=m.iridescenceThicknessMinimum,p.iridescenceThicknessMaximum.value=m.iridescenceThicknessMaximum,m.iridescenceMap&&(p.iridescenceMap.value=m.iridescenceMap,e(m.iridescenceMap,p.iridescenceMapTransform)),m.iridescenceThicknessMap&&(p.iridescenceThicknessMap.value=m.iridescenceThicknessMap,e(m.iridescenceThicknessMap,p.iridescenceThicknessMapTransform))),m.transmission>0&&(p.transmission.value=m.transmission,p.transmissionSamplerMap.value=x.texture,p.transmissionSamplerSize.value.set(x.width,x.height),m.transmissionMap&&(p.transmissionMap.value=m.transmissionMap,e(m.transmissionMap,p.transmissionMapTransform)),p.thickness.value=m.thickness,m.thicknessMap&&(p.thicknessMap.value=m.thicknessMap,e(m.thicknessMap,p.thicknessMapTransform)),p.attenuationDistance.value=m.attenuationDistance,p.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(p.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(p.anisotropyMap.value=m.anisotropyMap,e(m.anisotropyMap,p.anisotropyMapTransform))),p.specularIntensity.value=m.specularIntensity,p.specularColor.value.copy(m.specularColor),m.specularColorMap&&(p.specularColorMap.value=m.specularColorMap,e(m.specularColorMap,p.specularColorMapTransform)),m.specularIntensityMap&&(p.specularIntensityMap.value=m.specularIntensityMap,e(m.specularIntensityMap,p.specularIntensityMapTransform))}function g(p,m){m.matcap&&(p.matcap.value=m.matcap)}function _(p,m){let x=t.get(m).light;p.referencePosition.value.setFromMatrixPosition(x.matrixWorld),p.nearDistance.value=x.shadow.camera.near,p.farDistance.value=x.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function fy(s,t,e,n){let i={},r={};function o(x,w){let v=w.program;n.uniformBlockBinding(x,v,i[x.id])}function a(x,w){let v=i[x.id];v===void 0&&(g(x),v=c(x),i[x.id]=v,x.addEventListener("dispose",p));let b=w.program;n.updateUBOMapping(x,b);let M=t.render.frame;r[x.id]!==M&&(l(x),r[x.id]=M)}function c(x){let w=s.createBuffer(),v=x.__size,b=x.usage;return s.bindBuffer(s.UNIFORM_BUFFER,w),s.bufferData(s.UNIFORM_BUFFER,v,b),s.bindBuffer(s.UNIFORM_BUFFER,null),w}function l(x){let w=i[x.id],v=x.uniforms,b=x.__cache;s.bindBuffer(s.UNIFORM_BUFFER,w);for(let M=0,y=v.length;M<y;M++){let A=v[M];if(Array.isArray(A))for(let k=0,N=A.length;k<N;k++)h(A[k],M,k,b);else h(A,M,0,b)}s.bindBuffer(s.UNIFORM_BUFFER,null)}function h(x,w,v,b){if(u(x,w,v,b)===!0){let M=x.__offset,y=x.value;if(Array.isArray(y)){let A=0;for(let k=0;k<y.length;k++){let N=y[k],F=_(N,!0);d(N,x.__data,A),A+=F.storage/Float32Array.BYTES_PER_ELEMENT}}else d(y,x.__data,0);s.bufferSubData(s.UNIFORM_BUFFER,M,x.__data)}}function d(x,w,v){typeof x=="number"||typeof x=="boolean"?w[v]=x:x.isMatrix3?(w[v]=x.elements[0],w[v+1]=x.elements[1],w[v+2]=x.elements[2],w[v+3]=0,w[v+4]=x.elements[3],w[v+5]=x.elements[4],w[v+6]=x.elements[5],w[v+7]=0,w[v+8]=x.elements[6],w[v+9]=x.elements[7],w[v+10]=x.elements[8],w[v+11]=0):ArrayBuffer.isView(x)?w.set(x.subarray(0,w.length-v),v):x.toArray(w,v)}function u(x,w,v,b){let M=x.value,y=w+"_"+v;if(Array.isArray(M)){b[y]===void 0&&(b[y]=[]);let A=b[y],k=!1;for(let N=0;N<M.length;N++)f(M[N],A,N)===!0&&(k=!0);return k}return f(M,b,y)}function f(x,w,v){if(w[v]===void 0)return typeof x=="number"||typeof x=="boolean"?w[v]=x:ArrayBuffer.isView(x)?w[v]=x.slice():w[v]=x.clone(),!0;{let b=w[v];if(typeof x=="number"||typeof x=="boolean"){if(b!==x)return w[v]=x,!0}else{if(ArrayBuffer.isView(x))return!0;if(b.equals(x)===!1)return b.copy(x),!0}}return!1}function g(x){let w=x.uniforms,v=0,b=16;for(let y=0,A=w.length;y<A;y++){let k=Array.isArray(w[y])?w[y]:[w[y]];for(let N=0,F=k.length;N<F;N++){let U=k[N],L=Array.isArray(U.value)?U.value:[U.value],C=Array.isArray(w[y])||Array.isArray(U.value),B=v;for(let G=0,Y=L.length;G<Y;G++){let W=L[G],Z=_(W,C),et=v%b,K=et%Z.boundary,xt=et+K;v+=K,xt!==0&&b-xt<Z.storage&&(v+=b-xt),G===0&&(B=v),v+=Z.storage}let O=U.type==="int"?Int32Array:U.type==="uint"?Uint32Array:Float32Array;U.__data=new O((v-B)/Float32Array.BYTES_PER_ELEMENT),U.__offset=B}}let M=v%b;return M>0&&(v+=b-M),x.__size=v,x.__cache={},this}function _(x,w){let v={boundary:0,storage:0};return typeof x=="number"||typeof x=="boolean"?(v.boundary=4,v.storage=4):x.isVector2?(v.boundary=8,v.storage=8):x.isVector3||x.isColor?(v.boundary=16,v.storage=12):x.isVector4?(v.boundary=16,v.storage=16):x.isMatrix3?(v.boundary=16,v.storage=48):x.isMatrix4?(v.boundary=16,v.storage=64):x.isTexture?Qt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(x)?(v.boundary=16,v.storage=x.byteLength):Qt("WebGLRenderer: Unsupported uniform value type.",x),w===!0&&(v.boundary=16,v.storage=Math.ceil(v.storage/16)*16),v}function p(x){let w=x.target;w.removeEventListener("dispose",p),s.deleteBuffer(i[w.id]),delete i[w.id],delete r[w.id]}function m(){for(let x in i)s.deleteBuffer(i[x]);i={},r={}}return{bind:o,update:a,dispose:m}}var py=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),xi=null;function my(){return xi===null&&(xi=new fa(py,16,16,ls,si),xi.name="DFG_LUT",xi.minFilter=bn,xi.magFilter=bn,xi.wrapS=ui,xi.wrapT=ui,xi.generateMipmaps=!1,xi.needsUpdate=!0),xi}var _l=class{constructor(t={}){let{canvas:e=Qu(),context:n=null,depth:i=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reversedDepthBuffer:u=!1,outputBufferType:f=In}=t;this.isWebGLRenderer=!0;let g;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=n.getContextAttributes().alpha}else g=o;let _=f,p=new Set([za,Oa,Ua]),m=new Set([In,ni,hr,As,Na,Ba]),x=new Uint32Array(4),w=new Int32Array(4),v={textures:[],min:[],max:[],resolution:[]},b=null,M=null,y=[],A=[],k=null;this.domElement=e,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=gi,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let N=this,F=!1,U=null,L=null,C=null,B=null;this._outputColorSpace=Qe;let O=0,G=0,Y=null,W=-1,Z=null,et=new Ue,K=new Ue,xt=null,tt=new Zt(0),dt=0,Rt=e.width,Nt=e.height,Tt=1,Ct=null,Xt=null,Yt=new Ue(0,0,Rt,Nt),jt=new Ue(0,0,Rt,Nt),me=!1,Kt=new is,Fe=new pa,ke=!1,re=!1,Ae=new Re,Fn=new X,_e=new Ue,Ce={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},_n=!1;function An(){return Y===null?Tt:1}let H=n;function un(T,D){return e.getContext(T,D)}let Ie,Pe,Et,Ve,$t,ne,P,E,$,pt,lt,vt,Mt,st,rt,bt,V,ot,it,yt,ft,_t,zt;try{let T={alpha:!0,depth:i,stencil:r,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"187"}`),e.addEventListener("webglcontextlost",qt,!1),e.addEventListener("webglcontextrestored",ae,!1),e.addEventListener("webglcontextcreationerror",It,!1),H===null){let D="webgl2";if(H=un(D,T),H===null)throw un(D)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}Wt()}catch(T){throw e.removeEventListener("webglcontextlost",qt,!1),e.removeEventListener("webglcontextrestored",ae,!1),e.removeEventListener("webglcontextcreationerror",It,!1),ee("WebGLRenderer: "+T.message),T}function Wt(){Ie=new Ag(H),Ie.init(),ft=new ly(H,Ie),Pe=new mg(H,Ie,t,ft),Et=new oy(H,Ie),Pe.reversedDepthBuffer&&u&&Et.buffers.depth.setReversed(!0),L=H.createFramebuffer(),C=H.createFramebuffer(),B=H.createFramebuffer(),Ve=new Rg(H),$t=new Xx,ne=new ay(H,Ie,Et,$t,Pe,ft,Ve),P=new Eg(N),E=new Pp(H),_t=new fg(H,E),$=new Tg(H,E,Ve,_t),pt=new Pg(H,$,E,_t,Ve),ot=new Ig(H,Pe,ne),rt=new gg($t),lt=new qx(N,P,Ie,Pe,_t,rt),vt=new dy(N,$t),Mt=new $x,st=new ty(Ie),V=new dg(N,P,Et,pt,g,c),bt=new ry(N,pt,Pe),zt=new fy(H,Ve,Pe,Et),it=new pg(H,Ie,Ve),yt=new Cg(H,Ie,Ve),Ve.programs=lt.programs,N.capabilities=Pe,N.extensions=Ie,N.properties=$t,N.renderLists=Mt,N.shadowMap=bt,N.state=Et,N.info=Ve}_!==In&&(k=new Lg(_,e.width,e.height,a,i,r));let mt=new ph(N,H);this.xr=mt,this.getContext=function(){return H},this.getContextAttributes=function(){return H.getContextAttributes()},this.forceContextLoss=function(){let T=Ie.get("WEBGL_lose_context");T&&T.loseContext()},this.forceContextRestore=function(){let T=Ie.get("WEBGL_lose_context");T&&T.restoreContext()},this.getPixelRatio=function(){return Tt},this.setPixelRatio=function(T){T!==void 0&&(Tt=T,this.setSize(Rt,Nt,!1))},this.getSize=function(T){return T.set(Rt,Nt)},this.setSize=function(T,D,Q=!0){if(mt.isPresenting){Qt("WebGLRenderer: Can't change size while VR device is presenting.");return}Rt=T,Nt=D,e.width=Math.floor(T*Tt),e.height=Math.floor(D*Tt),Q===!0&&(e.style.width=T+"px",e.style.height=D+"px"),k!==null&&k.setSize(e.width,e.height),this.setViewport(0,0,T,D)},this.getDrawingBufferSize=function(T){return T.set(Rt*Tt,Nt*Tt).floor()},this.setDrawingBufferSize=function(T,D,Q){Rt=T,Nt=D,Tt=Q,e.width=Math.floor(T*Q),e.height=Math.floor(D*Q),this.setViewport(0,0,T,D)},this.setEffects=function(T){if(_===In){ee("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(T){for(let D=0;D<T.length;D++)if(T[D].isOutputPass===!0){Qt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}k.setEffects(T||[])},this.getCurrentViewport=function(T){return T.copy(et)},this.getViewport=function(T){return T.copy(Yt)},this.setViewport=function(T,D,Q,J){T.isVector4?Yt.set(T.x,T.y,T.z,T.w):Yt.set(T,D,Q,J),Et.viewport(et.copy(Yt).multiplyScalar(An()).round())},this.getScissor=function(T){return T.copy(jt)},this.setScissor=function(T,D,Q,J){T.isVector4?jt.set(T.x,T.y,T.z,T.w):jt.set(T,D,Q,J),Et.scissor(K.copy(jt).multiplyScalar(An()).round())},this.getScissorTest=function(){return me},this.setScissorTest=function(T){Et.setScissorTest(me=T)},this.setOpaqueSort=function(T){Ct=T},this.setTransparentSort=function(T){Xt=T},this.getClearColor=function(T){return T.copy(V.getClearColor())},this.setClearColor=function(){V.setClearColor(...arguments)},this.getClearAlpha=function(){return V.getClearAlpha()},this.setClearAlpha=function(){V.setClearAlpha(...arguments)},this.clear=function(T=!0,D=!0,Q=!0){let J=0;if(T){let j=!1;if(Y!==null){let St=Y.texture.format;j=p.has(St)}if(j){let St=Y.texture.type,Dt=m.has(St),At=V.getClearColor(),Pt=V.getClearAlpha(),Ht=At.r,te=At.g,fe=At.b;Dt?(x[0]=Ht,x[1]=te,x[2]=fe,x[3]=Pt,H.clearBufferuiv(H.COLOR,0,x)):(w[0]=Ht,w[1]=te,w[2]=fe,w[3]=Pt,H.clearBufferiv(H.COLOR,0,w))}else J|=H.COLOR_BUFFER_BIT}D&&(J|=H.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),Q&&(J|=H.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),J!==0&&H.clear(J)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(T){T.setRenderer(this),U=T},this.dispose=function(){e.removeEventListener("webglcontextlost",qt,!1),e.removeEventListener("webglcontextrestored",ae,!1),e.removeEventListener("webglcontextcreationerror",It,!1),V.dispose(),Mt.dispose(),st.dispose(),ne.dispose(),$t.dispose(),P.dispose(),pt.dispose(),$.dispose(),_t.dispose(),zt.dispose(),lt.dispose(),mt.dispose(),mt.removeEventListener("sessionstart",Ao),mt.removeEventListener("sessionend",Sr),zn.stop()};function qt(T){T.preventDefault(),$c("WebGLRenderer: Context Lost."),F=!0}function ae(){$c("WebGLRenderer: Context Restored."),F=!1;let T=Ve.autoReset,D=bt.enabled,Q=bt.autoUpdate,J=bt.needsUpdate,j=bt.type;Wt(),Ve.autoReset=T,bt.enabled=D,bt.autoUpdate=Q,bt.needsUpdate=J,bt.type=j}function It(T){ee("WebGLRenderer: A WebGL context could not be created. Reason: ",T.statusMessage)}function ge(T){let D=T.target;D.removeEventListener("dispose",ge),qe(D)}function qe(T){li(T),$t.remove(T)}function li(T){let D=$t.get(T).programs;D!==void 0&&(D.forEach(function(Q){lt.releaseProgram(Q)}),T.isShaderMaterial&&lt.releaseShaderCache(T))}this.renderBufferDirect=function(T,D,Q,J,j,St){D===null&&(D=Ce);let Dt=j.isMesh&&j.matrixWorld.determinantAffine()<0,At=Co(T,D,Q,J,j);Et.setMaterial(J,Dt);let Pt=Q.index,Ht=1;if(J.wireframe===!0){if(Pt=$.getWireframeAttribute(Q),Pt===void 0)return;Ht=2}let te=Q.drawRange,fe=Q.attributes.position,kt=te.start*Ht,le=(te.start+te.count)*Ht;St!==null&&(kt=Math.max(kt,St.start*Ht),le=Math.min(le,(St.start+St.count)*Ht)),Pt!==null?(kt=Math.max(kt,0),le=Math.min(le,Pt.count)):fe!=null&&(kt=Math.max(kt,0),le=Math.min(le,fe.count));let ze=le-kt;if(ze<0||ze===1/0)return;_t.setup(j,J,At,Q,Pt);let Se,Te=it;if(Pt!==null&&(Se=E.get(Pt),Te=yt,Te.setIndex(Se)),j.isMesh)J.wireframe===!0?(Et.setLineWidth(J.wireframeLinewidth*An()),Te.setMode(H.LINES)):Te.setMode(H.TRIANGLES);else if(j.isLine){let Xe=J.linewidth;Xe===void 0&&(Xe=1),Et.setLineWidth(Xe*An()),j.isLineSegments?Te.setMode(H.LINES):j.isLineLoop?Te.setMode(H.LINE_LOOP):Te.setMode(H.LINE_STRIP)}else j.isPoints?Te.setMode(H.POINTS):j.isSprite&&Te.setMode(H.TRIANGLES);if(j.isBatchedMesh)if(Ie.get("WEBGL_multi_draw"))Te.renderMultiDraw(j._multiDrawStarts,j._multiDrawCounts,j._multiDrawCount);else{let Xe=j._multiDrawStarts,Bt=j._multiDrawCounts,Ge=j._multiDrawCount,Me=Pt?E.get(Pt).bytesPerElement:1,bi=$t.get(J).currentProgram.getUniforms();for(let He=0;He<Ge;He++)bi.setValue(H,"_gl_DrawID",He),Te.render(Xe[He]/Me,Bt[He])}else if(j.isInstancedMesh)Te.renderInstances(kt,ze,j.count);else if(Q.isInstancedBufferGeometry){let Xe=Q._maxInstanceCount!==void 0?Q._maxInstanceCount:1/0,Bt=Math.min(Q.instanceCount,Xe);Te.renderInstances(kt,ze,Bt)}else Te.render(kt,ze)};function Eo(T,D,Q,J){U!==null&&T.isNodeMaterial&&U.setObject(J,T),ke===!0&&rt.setState(T,Q,!1),T.transparent===!0&&T.side===mi&&T.forceSinglePass===!1?(T.side=ln,T.needsUpdate=!0,fs(T,D,J),T.side=as,T.needsUpdate=!0,fs(T,D,J),T.side=mi):fs(T,D,J)}this.compile=function(T,D,Q=null){Q===null&&(Q=T),U!==null&&U.renderStart(T,D,Q),M=st.get(Q),M.init(D),A.push(M),Q.traverseVisible(function(j){j.isLight&&j.layers.test(D.layers)&&(M.pushLight(j),j.castShadow&&M.pushShadow(j))}),T!==Q&&T.traverseVisible(function(j){j.isLight&&j.layers.test(D.layers)&&(M.pushLight(j),j.castShadow&&M.pushShadow(j))}),M.setupLights(),U!==null&&U.updateLights(M.state.lightsArray),re=this.localClippingEnabled,ke=rt.init(this.clippingPlanes,re),ke===!0&&rt.setGlobalState(this.clippingPlanes,D),U!==null&&bt.render(M.state.shadowsArray,Q,D);let J=new Set;return T.traverse(function(j){if(!(j.isMesh||j.isPoints||j.isLine||j.isSprite))return;let St=j.material;if(St)if(Array.isArray(St))for(let Dt=0;Dt<St.length;Dt++){let At=St[Dt];Eo(At,Q,D,j),J.add(At)}else Eo(St,Q,D,j),J.add(St)}),M=A.pop(),U!==null&&U.renderEnd(),J},this.compileAsync=function(T,D,Q=null){let J=this.compile(T,D,Q);return new Promise(j=>{function St(){if(J.forEach(function(Dt){let Pt=$t.get(Dt).currentProgram;(Pt===void 0||Pt.isReady())&&J.delete(Dt)}),J.size===0){j(T);return}setTimeout(St,10)}Ie.get("KHR_parallel_shader_compile")!==null?St():setTimeout(St,10)})};let br=null;function Vl(T){br&&br(T)}function Ao(){zn.stop()}function Sr(){zn.start()}let zn=new Rd;zn.setAnimationLoop(Vl),typeof self<"u"&&zn.setContext(self),this.setAnimationLoop=function(T){br=T,mt.setAnimationLoop(T),T===null?zn.stop():zn.start()},mt.addEventListener("sessionstart",Ao),mt.addEventListener("sessionend",Sr),this.render=function(T,D){if(D!==void 0&&D.isCamera!==!0){ee("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(F===!0)return;U!==null&&U.renderStart(T,D);let Q=mt.enabled===!0&&mt.isPresenting===!0,J=k!==null&&(Y===null||Q)&&k.begin(N,Y);if(T.matrixWorldAutoUpdate===!0&&T.updateMatrixWorld(),D.parent===null&&D.matrixWorldAutoUpdate===!0&&D.updateMatrixWorld(),mt.enabled===!0&&mt.isPresenting===!0&&(k===null||k.isCompositing()===!1)&&(mt.cameraAutoUpdate===!0&&mt.updateCamera(D),D=mt.getCamera()),T.isScene===!0&&T.onBeforeRender(N,T,D,Y),M=st.get(T,A.length),M.init(D),M.state.textureUnits=ne.getTextureUnits(),A.push(M),Ae.multiplyMatrices(D.projectionMatrix,D.matrixWorldInverse),D.isArrayCamera?Fe.setFromArrayCamera(D):Kt.setFromProjectionMatrix(Ae,Hn,D.reversedDepth),re=this.localClippingEnabled,ke=rt.init(this.clippingPlanes,re),b=Mt.get(T,y.length),b.init(),y.push(b),this.info.render.frame++,mt.enabled===!0&&mt.isPresenting===!0){let Dt=N.xr.getDepthSensingMesh();Dt!==null&&ds(Dt,D,-1/0,N.sortObjects)}ds(T,D,0,N.sortObjects),b.finish(),U!==null&&U.updateLights(M.state.lightsArray),N.sortObjects===!0&&b.sort(Ct,Xt),_n=mt.enabled===!1||mt.isPresenting===!1||mt.hasDepthSensing()===!1,_n&&V.addToRenderList(b,T),this.info.autoReset===!0&&this.info.reset(),ke===!0&&rt.beginShadows();let j=M.state.shadowsArray;if(bt.render(j,T,D),ke===!0&&rt.endShadows(),(J&&k.hasRenderPass())===!1){let Dt=b.opaque,At=b.transmissive;if(M.setupLights(),D.isArrayCamera){let Pt=D.cameras;if(At.length>0)for(let Ht=0,te=Pt.length;Ht<te;Ht++){let fe=Pt[Ht];Yi(Dt,At,T,fe)}_n&&V.render(T);for(let Ht=0,te=Pt.length;Ht<te;Ht++){let fe=Pt[Ht];wr(b,T,fe,fe.viewport)}}else At.length>0&&Yi(Dt,At,T,D),_n&&V.render(T),wr(b,T,D)}Y!==null&&G===0&&(ne.updateMultisampleRenderTarget(Y),ne.updateRenderTargetMipmap(Y)),J&&k.end(N),T.isScene===!0&&T.onAfterRender(N,T,D),_t.resetDefaultState(),W=-1,Z=null,A.pop(),A.length>0?(M=A[A.length-1],ne.setTextureUnits(M.state.textureUnits),ke===!0&&rt.setGlobalState(N.clippingPlanes,M.state.camera)):M=null,y.pop(),y.length>0?b=y[y.length-1]:b=null,U!==null&&U.renderEnd()};function ds(T,D,Q,J){if(T.visible===!1)return;if(T.layers.test(D.layers)){if(T.isGroup)Q=T.renderOrder;else if(T.isLOD)T.autoUpdate===!0&&T.update(D);else if(T.isLight)M.pushLight(T),T.castShadow&&M.pushShadow(T);else if(T.isSprite){let Dt=D.isArrayCamera?Fe:Kt;if(!T.frustumCulled||T.intersectsFrustum(Dt)){J&&_e.setFromMatrixPosition(T.matrixWorld).applyMatrix4(Ae);let At=pt.update(T),Pt=T.material;Pt.visible&&b.push(T,At,Pt,Q,_e.z,null,D)}}else if(T.isMesh||T.isLine||T.isPoints){let Dt=D.isArrayCamera?Fe:Kt;if(!T.frustumCulled||T.intersectsFrustum(Dt)){let At=pt.update(T),Pt=T.material;if(J&&(T.boundingSphere!==void 0?(T.boundingSphere===null&&T.computeBoundingSphere(),_e.copy(T.boundingSphere.center)):(At.boundingSphere===null&&At.computeBoundingSphere(),_e.copy(At.boundingSphere.center)),_e.applyMatrix4(T.matrixWorld).applyMatrix4(Ae)),Array.isArray(Pt)){let Ht=At.groups;for(let te=0,fe=Ht.length;te<fe;te++){let kt=Ht[te],le=Pt[kt.materialIndex];le&&le.visible&&b.push(T,At,le,Q,_e.z,kt,D)}}else Pt.visible&&b.push(T,At,Pt,Q,_e.z,null,D)}}}let St=T.children;for(let Dt=0,At=St.length;Dt<At;Dt++)ds(St[Dt],D,Q,J)}function wr(T,D,Q,J){let{opaque:j,transmissive:St,transparent:Dt}=T;M.setupLightsView(Q),ke===!0&&rt.setGlobalState(N.clippingPlanes,Q),J&&Et.viewport(et.copy(J)),j.length>0&&kn(j,D,Q),St.length>0&&kn(St,D,Q),Dt.length>0&&kn(Dt,D,Q),Et.buffers.depth.setTest(!0),Et.buffers.depth.setMask(!0),Et.buffers.color.setMask(!0),Et.setPolygonOffset(!1)}function Yi(T,D,Q,J){if((Q.isScene===!0?Q.overrideMaterial:null)!==null)return;if(M.state.transmissionRenderTarget[J.id]===void 0){let kt=Ie.has("EXT_color_buffer_half_float")||Ie.has("EXT_color_buffer_float");M.state.transmissionRenderTarget[J.id]=new Bn(1,1,{generateMipmaps:!0,type:kt?si:In,minFilter:Ui,samples:Math.max(4,Pe.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:pe.workingColorSpace})}let St=M.state.transmissionRenderTarget[J.id],Dt=J.viewport||et;St.setSize(Dt.z*N.transmissionResolutionScale,Dt.w*N.transmissionResolutionScale);let At=N.getRenderTarget(),Pt=N.getActiveCubeFace(),Ht=N.getActiveMipmapLevel();N.setRenderTarget(St),N.getClearColor(tt),dt=N.getClearAlpha(),dt<1&&N.setClearColor(16777215,.5),N.clear(),_n&&V.render(Q);let te=N.toneMapping;N.toneMapping=gi;let fe=J.viewport;if(J.viewport!==void 0&&(J.viewport=void 0),M.setupLightsView(J),ke===!0&&rt.setGlobalState(N.clippingPlanes,J),kn(T,Q,J),ne.updateMultisampleRenderTarget(St),ne.updateRenderTargetMipmap(St),Ie.has("WEBGL_multisampled_render_to_texture")===!1){let kt=!1;for(let le=0,ze=D.length;le<ze;le++){let Se=D[le],{object:Te,geometry:Xe,material:Bt,group:Ge}=Se;if(Bt.side===mi&&Te.layers.test(J.layers)){let Me=Bt.side;Bt.side=ln,Bt.needsUpdate=!0,To(Te,Q,J,Xe,Bt,Ge),Bt.side=Me,Bt.needsUpdate=!0,kt=!0}}kt===!0&&(ne.updateMultisampleRenderTarget(St),ne.updateRenderTargetMipmap(St))}N.setRenderTarget(At,Pt,Ht),N.setClearColor(tt,dt),fe!==void 0&&(J.viewport=fe),N.toneMapping=te}function kn(T,D,Q){let J=D.isScene===!0?D.overrideMaterial:null;for(let j=0,St=T.length;j<St;j++){let Dt=T[j],{object:At,geometry:Pt,group:Ht}=Dt,te=Dt.material;te.allowOverride===!0&&J!==null&&(te=J),At.layers.test(Q.layers)&&To(At,D,Q,Pt,te,Ht)}}function To(T,D,Q,J,j,St){U!==null&&j.isNodeMaterial&&U.setObject(T,j),T.onBeforeRender(N,D,Q,J,j,St),T.modelViewMatrix.multiplyMatrices(Q.matrixWorldInverse,T.matrixWorld),T.normalMatrix.getNormalMatrix(T.modelViewMatrix),j.onBeforeRender(N,D,Q,J,T,St),j.transparent===!0&&j.side===mi&&j.forceSinglePass===!1?(j.side=ln,j.needsUpdate=!0,N.renderBufferDirect(Q,D,J,j,T,St),j.side=as,j.needsUpdate=!0,N.renderBufferDirect(Q,D,J,j,T,St),j.side=mi):N.renderBufferDirect(Q,D,J,j,T,St),T.onAfterRender(N,D,Q,J,j,St)}function ci(T){let D=0;for(let Q of T)Q.texture!==null&&D++;return D}function fs(T,D,Q){D.isScene!==!0&&(D=Ce);let J=$t.get(T),j=M.state.lights,St=M.state.shadowsArray,Dt=j.state.version,At=lt.getParameters(T,j.state,St,D,Q,M.state.lightProbeGridArray),Pt=lt.getProgramCacheKey(At),Ht=J.programs;J.environment=T.isMeshStandardMaterial||T.isMeshLambertMaterial||T.isMeshPhongMaterial?D.environment:null,J.fog=D.fog;let te=T.isMeshStandardMaterial||T.isMeshLambertMaterial&&!T.envMap||T.isMeshPhongMaterial&&!T.envMap;J.envMap=P.get(T.envMap||J.environment,te),J.envMapRotation=J.environment!==null&&T.envMap===null?D.environmentRotation:T.envMapRotation,Ht===void 0&&(T.addEventListener("dispose",ge),Ht=new Map,J.programs=Ht,J.programVariants=new Map);let fe=Ht.get(Pt);if(fe!==void 0){if(J.currentProgram===fe&&J.lightsStateVersion===Dt)return Er(T,At),fe}else At.uniforms=lt.getUniforms(T),U!==null&&T.isNodeMaterial&&U.build(T,Q,At),T.onBeforeCompile(At,N),fe=lt.acquireProgram(At,Pt),Ht.set(Pt,fe),J.uniforms=At.uniforms;let kt=J.uniforms;return(!T.isShaderMaterial&&!T.isRawShaderMaterial||T.clipping===!0)&&(kt.clippingPlanes=rt.uniform),Er(T,At),J.needsLights=Ro(T),J.lightsStateVersion=Dt,J.needsLights&&(kt.ambientLightColor.value=j.state.ambient,kt.lightProbe.value=j.state.probe,kt.sunLights.value=j.state.sun,kt.sunLightShadows.value=j.state.sunShadow,kt.directionalLights.value=j.state.directional,kt.directionalLightShadows.value=j.state.directionalShadow,kt.spotLights.value=j.state.spot,kt.spotLightShadows.value=j.state.spotShadow,kt.rectAreaLights.value=j.state.rectArea,kt.ltc_1.value=j.state.rectAreaLTC1,kt.ltc_2.value=j.state.rectAreaLTC2,kt.pointLights.value=j.state.point,kt.pointLightShadows.value=j.state.pointShadow,kt.hemisphereLights.value=j.state.hemi,kt.sunShadowMatrix.value=j.state.sunShadowMatrix,kt.sunShadowCascade.value=j.state.sunShadowCascade,kt.directionalShadowMatrix.value=j.state.directionalShadowMatrix,kt.spotLightMatrix.value=j.state.spotLightMatrix,kt.spotLightMap.value=j.state.spotLightMap,kt.pointShadowMatrix.value=j.state.pointShadowMatrix),J.numLightProbeGrids=ci(M.state.lightProbeGridArray),J.currentProgram=fe,J.uniformsList=null,fe}function Gl(T,D,Q,J,j){let St=$t.get(T),Dt=St.currentProgram.id+","+J+","+j,At=St.programVariants.get(Dt);return At===void 0?(At=fs(T,D,Q),St.programVariants.set(Dt,At)):(St.currentProgram=At,St.uniformsList=null,St.outputColorSpace=J,St.toneMapping=j),At}function ps(T){if(T.uniformsList===null){let D=T.currentProgram.getUniforms();T.uniformsList=ur.seqWithValue(D.seq,T.uniforms)}return T.uniformsList}function Er(T,D){let Q=$t.get(T);Q.outputColorSpace=D.outputColorSpace,Q.batching=D.batching,Q.batchingColor=D.batchingColor,Q.instancing=D.instancing,Q.instancingColor=D.instancingColor,Q.instancingMorph=D.instancingMorph,Q.skinning=D.skinning,Q.morphTargets=D.morphTargets,Q.morphNormals=D.morphNormals,Q.morphColors=D.morphColors,Q.morphTargetsCount=D.morphTargetsCount,Q.numClippingPlanes=D.numClippingPlanes,Q.numIntersection=D.numClipIntersection,Q.vertexAlphas=D.vertexAlphas,Q.vertexTangents=D.vertexTangents,Q.toneMapping=D.toneMapping}function Co(T,D,Q,J,j){D.isScene!==!0&&(D=Ce),ne.resetTextureUnits();let St=D.fog,Dt=J.isMeshStandardMaterial||J.isMeshLambertMaterial||J.isMeshPhongMaterial?D.environment:null,At=Y===null?N.outputColorSpace:Y.isXRRenderTarget===!0?Y.texture.colorSpace:pe.workingColorSpace,Pt=J.isMeshStandardMaterial||J.isMeshLambertMaterial&&!J.envMap||J.isMeshPhongMaterial&&!J.envMap,Ht=P.get(J.envMap||Dt,Pt),te=J.vertexColors===!0&&!!Q.attributes.color&&Q.attributes.color.itemSize===4,fe=!!Q.attributes.tangent&&(!!J.normalMap||J.anisotropy>0),kt=!!Q.morphAttributes.position,le=!!Q.morphAttributes.normal,ze=!!Q.morphAttributes.color,Se=gi;J.toneMapped&&(Y===null||Y.isXRRenderTarget===!0)&&(Se=N.toneMapping);let Te=Q.morphAttributes.position||Q.morphAttributes.normal||Q.morphAttributes.color,Xe=Te!==void 0?Te.length:0,Bt=$t.get(J),Ge=M.state.lights;if(ke===!0&&(re===!0||T!==Z)){let Le=T===Z&&J.id===W;rt.setState(J,T,Le)}let Me=!1,bi=!1;J.version===Bt.__version?Bt.needsLights&&Bt.lightsStateVersion!==Ge.state.version||j.isBatchedMesh&&Bt.batching===!1||!j.isBatchedMesh&&Bt.batching===!0||j.isBatchedMesh&&Bt.batchingColor===!0&&j._colorsTexture===null||j.isBatchedMesh&&Bt.batchingColor===!1&&j._colorsTexture!==null||j.isInstancedMesh&&Bt.instancing===!1||!j.isInstancedMesh&&Bt.instancing===!0||j.isSkinnedMesh&&Bt.skinning===!1||!j.isSkinnedMesh&&Bt.skinning===!0||j.isInstancedMesh&&Bt.instancingColor===!0&&j.instanceColor===null||j.isInstancedMesh&&Bt.instancingColor===!1&&j.instanceColor!==null||j.isInstancedMesh&&Bt.instancingMorph===!0&&j.morphTexture===null||j.isInstancedMesh&&Bt.instancingMorph===!1&&j.morphTexture!==null||Bt.envMap!==Ht||J.fog===!0&&Bt.fog!==St||Bt.numClippingPlanes!==void 0&&(Bt.numClippingPlanes!==rt.numPlanes||Bt.numIntersection!==rt.numIntersection)||Bt.vertexAlphas!==te||Bt.vertexTangents!==fe||Bt.morphTargets!==kt||Bt.morphNormals!==le||Bt.morphColors!==ze||Bt.morphTargetsCount!==Xe||Bt.numLightProbeGrids!==ci(M.state.lightProbeGridArray)?Me=!0:(Bt.outputColorSpace!==At||Bt.toneMapping!==Se)&&(bi=!0):(Me=!0,Bt.__version=J.version);let He=Bt.currentProgram;(Me===!0||bi===!0)&&(He=bi===!0?Gl(J,D,j,At,Se):fs(J,D,j),U&&J.isNodeMaterial&&U.onUpdateProgram(J,He,Bt));let gs=!1,Jn=!1,Si=!1,xe=He.getUniforms(),je=Bt.uniforms;if(Et.useProgram(He.program)&&(gs=!0,Jn=!0,Si=!0),J.id!==W&&(W=J.id,Jn=!0),gs||Z!==T){Et.buffers.depth.getReversed()&&T.reversedDepth!==!0&&(T._reversedDepth=!0,T.updateProjectionMatrix()),xe.setValue(H,"projectionMatrix",T.projectionMatrix),xe.setValue(H,"viewMatrix",T.matrixWorldInverse);let Ye=xe.map.cameraPosition;Ye!==void 0&&Ye.setValue(H,Fn.setFromMatrixPosition(T.matrixWorld)),Pe.logarithmicDepthBuffer&&xe.setValue(H,"logDepthBufFC",2/(Math.log(T.far+1)/Math.LN2)),(J.isMeshPhongMaterial||J.isMeshToonMaterial||J.isMeshLambertMaterial||J.isMeshBasicMaterial||J.isMeshStandardMaterial||J.isShaderMaterial)&&xe.setValue(H,"isOrthographic",T.isOrthographicCamera===!0),Z!==T&&(Z=T,Jn=!0,Si=!0)}if(Bt.needsLights&&(Ge.state.sunShadowMap.length>0&&xe.setValue(H,"sunShadowMap",Ge.state.sunShadowMap,ne),Ge.state.directionalShadowMap.length>0&&xe.setValue(H,"directionalShadowMap",Ge.state.directionalShadowMap,ne),Ge.state.spotShadowMap.length>0&&xe.setValue(H,"spotShadowMap",Ge.state.spotShadowMap,ne),Ge.state.pointShadowMap.length>0&&xe.setValue(H,"pointShadowMap",Ge.state.pointShadowMap,ne)),j.isSkinnedMesh){xe.setOptional(H,j,"bindMatrix"),xe.setOptional(H,j,"bindMatrixInverse");let Le=j.skeleton;Le&&(Le.boneTexture===null&&Le.computeBoneTexture(),xe.setValue(H,"boneTexture",Le.boneTexture,ne))}j.isBatchedMesh&&(xe.setOptional(H,j,"batchingTexture"),xe.setValue(H,"batchingTexture",j._matricesTexture,ne),xe.setOptional(H,j,"batchingIdTexture"),xe.setValue(H,"batchingIdTexture",j._indirectTexture,ne),xe.setOptional(H,j,"batchingColorTexture"),j._colorsTexture!==null&&xe.setValue(H,"batchingColorTexture",j._colorsTexture,ne));let Ln=Q.morphAttributes;if((Ln.position!==void 0||Ln.normal!==void 0||Ln.color!==void 0)&&ot.update(j,Q,He),(Jn||Bt.receiveShadow!==j.receiveShadow)&&(Bt.receiveShadow=j.receiveShadow,xe.setValue(H,"receiveShadow",j.receiveShadow)),(J.isMeshStandardMaterial||J.isMeshLambertMaterial||J.isMeshPhongMaterial)&&J.envMap===null&&D.environment!==null&&(je.envMapIntensity.value=D.environmentIntensity),je.dfgLUT!==void 0&&(je.dfgLUT.value=my()),Jn){if(xe.setValue(H,"toneMappingExposure",N.toneMappingExposure),Bt.needsLights&&ms(je,Si),St&&J.fog===!0&&vt.refreshFogUniforms(je,St),vt.refreshMaterialUniforms(je,J,Tt,Nt,M.state.transmissionRenderTarget[T.id]),Bt.needsLights&&Bt.numLightProbeGrids>0){let Le=v,Ye=0;for(let dn of M.state.lightProbeGridArray)dn.texture!==null&&(Le.textures[Ye]=dn.texture,Le.min[Ye]=dn.boundingBox.min,Le.max[Ye]=dn.boundingBox.max,Le.resolution[Ye]=dn.resolution,Ye++);for(let dn in Le)Le[dn].length=Ye;je.probesSH.value=Le.textures,je.probesMin.value=Le.min,je.probesMax.value=Le.max,je.probesResolution.value=Le.resolution}ur.upload(H,ps(Bt),je,ne)}if(J.isShaderMaterial&&J.uniformsNeedUpdate===!0&&(ur.upload(H,ps(Bt),je,ne),J.uniformsNeedUpdate=!1),J.isSpriteMaterial&&xe.setValue(H,"center",j.center),xe.setValue(H,"modelViewMatrix",j.modelViewMatrix),xe.setValue(H,"normalMatrix",j.normalMatrix),xe.setValue(H,"modelMatrix",j.matrixWorld),J.uniformsGroups!==void 0){let Le=J.uniformsGroups;for(let Ye=0,dn=Le.length;Ye<dn;Ye++){let xs=Le[Ye];zt.update(xs,He),zt.bind(xs,He)}}return He}function ms(T,D){T.ambientLightColor.needsUpdate=D,T.lightProbe.needsUpdate=D,T.sunLights.needsUpdate=D,T.sunLightShadows.needsUpdate=D,T.directionalLights.needsUpdate=D,T.directionalLightShadows.needsUpdate=D,T.pointLights.needsUpdate=D,T.pointLightShadows.needsUpdate=D,T.spotLights.needsUpdate=D,T.spotLightShadows.needsUpdate=D,T.rectAreaLights.needsUpdate=D,T.hemisphereLights.needsUpdate=D}function Ro(T){return T.isMeshLambertMaterial||T.isMeshToonMaterial||T.isMeshPhongMaterial||T.isMeshStandardMaterial||T.isShadowMaterial||T.isShaderMaterial&&T.lights===!0}this.getActiveCubeFace=function(){return O},this.getActiveMipmapLevel=function(){return G},this.getRenderTarget=function(){return Y},this.setRenderTargetTextures=function(T,D,Q){let J=$t.get(T);J.__autoAllocateDepthBuffer=T.resolveDepthBuffer===!1,J.__autoAllocateDepthBuffer===!1&&(J.__useRenderToTexture=!1),$t.get(T.texture).__webglTexture=D,$t.get(T.depthTexture).__webglTexture=J.__autoAllocateDepthBuffer?void 0:Q,J.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(T,D){let Q=$t.get(T);Q.__webglFramebuffer=D,Q.__useDefaultFramebuffer=D===void 0},this.setRenderTarget=function(T,D=0,Q=0){Y=T,O=D,G=Q;let J=null,j=!1,St=!1;if(T){let At=$t.get(T);if(At.__useDefaultFramebuffer!==void 0){Et.bindFramebuffer(H.FRAMEBUFFER,At.__webglFramebuffer),et.copy(T.viewport),K.copy(T.scissor),xt=T.scissorTest,Et.viewport(et),Et.scissor(K),Et.setScissorTest(xt),W=-1;return}else if(At.__webglFramebuffer===void 0)ne.setupRenderTarget(T);else if(At.__hasExternalTextures)ne.rebindTextures(T,$t.get(T.texture).__webglTexture,$t.get(T.depthTexture).__webglTexture);else if(T.depthBuffer){let te=T.depthTexture;if(At.__boundDepthTexture!==te){if(te!==null&&$t.has(te)&&(T.width!==te.image.width||T.height!==te.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");ne.setupDepthRenderbuffer(T)}}let Pt=T.texture;(Pt.isData3DTexture||Pt.isDataArrayTexture||Pt.isCompressedArrayTexture)&&(St=!0);let Ht=$t.get(T).__webglFramebuffer;T.isWebGLCubeRenderTarget?(Array.isArray(Ht[D])?J=Ht[D][Q]:J=Ht[D],j=!0):T.samples>0&&ne.useMultisampledRTT(T)===!1?J=$t.get(T).__webglMultisampledFramebuffer:Array.isArray(Ht)?J=Ht[Q]:J=Ht,et.copy(T.viewport),K.copy(T.scissor),xt=T.scissorTest}else et.copy(Yt).multiplyScalar(Tt).floor(),K.copy(jt).multiplyScalar(Tt).floor(),xt=me;if(Q!==0&&(J=L),Et.bindFramebuffer(H.FRAMEBUFFER,J)&&Et.drawBuffers(T,J),Et.viewport(et),Et.scissor(K),Et.setScissorTest(xt),j){let At=$t.get(T.texture);H.framebufferTexture2D(H.FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_CUBE_MAP_POSITIVE_X+D,At.__webglTexture,Q)}else if(St){let At=D;for(let Pt=0;Pt<T.textures.length;Pt++){let Ht=$t.get(T.textures[Pt]);H.framebufferTextureLayer(H.FRAMEBUFFER,H.COLOR_ATTACHMENT0+Pt,Ht.__webglTexture,Q,At)}}else if(T!==null&&Q!==0){let At=$t.get(T.texture);H.framebufferTexture2D(H.FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_2D,At.__webglTexture,Q)}W=-1};function Ar(T){let D=$t.get(T);return(D.__readFormat!==T.format||D.__readType!==T.type)&&(D.__readFormat=T.format,D.__readType=T.type,D.__formatReadable=Pe.textureFormatReadable(T.format),D.__typeReadable=Pe.textureTypeReadable(T.type)),D}this.readRenderTargetPixels=function(T,D,Q,J,j,St,Dt,At=0){if(!(T&&T.isWebGLRenderTarget)){ee("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Pt=$t.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&Dt!==void 0&&(Pt=Pt[Dt],Array.isArray(Pt)&&(Pt=Pt[0])),Pt){Et.bindFramebuffer(H.FRAMEBUFFER,Pt);try{let Ht=T.textures[At],te=Ht.format,fe=Ht.type;T.textures.length>1&&H.readBuffer(H.COLOR_ATTACHMENT0+At);let kt=Ar(Ht);if(kt.__formatReadable===!1){ee("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(kt.__typeReadable===!1){ee("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}D>=0&&D<=T.width-J&&Q>=0&&Q<=T.height-j&&H.readPixels(D,Q,J,j,ft.convert(te),ft.convert(fe),St)}finally{let Ht=Y!==null?$t.get(Y).__webglFramebuffer:null;Et.bindFramebuffer(H.FRAMEBUFFER,Ht)}}},this.readRenderTargetPixelsAsync=async function(T,D,Q,J,j,St,Dt,At=0){if(!(T&&T.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Pt=$t.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&Dt!==void 0&&(Pt=Pt[Dt],Array.isArray(Pt)&&(Pt=Pt[0])),Pt)if(D>=0&&D<=T.width-J&&Q>=0&&Q<=T.height-j){Et.bindFramebuffer(H.FRAMEBUFFER,Pt);let Ht=T.textures[At],te=Ht.format,fe=Ht.type;T.textures.length>1&&H.readBuffer(H.COLOR_ATTACHMENT0+At);let kt=Ar(Ht);if(kt.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(kt.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let le=H.createBuffer();H.bindBuffer(H.PIXEL_PACK_BUFFER,le),H.bufferData(H.PIXEL_PACK_BUFFER,St.byteLength,H.STREAM_READ),H.readPixels(D,Q,J,j,ft.convert(te),ft.convert(fe),0),H.bindBuffer(H.PIXEL_PACK_BUFFER,null);let ze=Y!==null?$t.get(Y).__webglFramebuffer:null;Et.bindFramebuffer(H.FRAMEBUFFER,ze);let Se=H.fenceSync(H.SYNC_GPU_COMMANDS_COMPLETE,0);return H.flush(),await ed(H,Se,4),H.bindBuffer(H.PIXEL_PACK_BUFFER,le),H.getBufferSubData(H.PIXEL_PACK_BUFFER,0,St),H.bindBuffer(H.PIXEL_PACK_BUFFER,null),H.deleteBuffer(le),H.deleteSync(Se),St}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(T,D=null,Q=0){let J=Math.pow(2,-Q),j=Math.floor(T.image.width*J),St=Math.floor(T.image.height*J),Dt=D!==null?D.x:0,At=D!==null?D.y:0;ne.setTexture2D(T,0),H.copyTexSubImage2D(H.TEXTURE_2D,Q,0,0,Dt,At,j,St),Et.unbindTexture()},this.copyTextureToTexture=function(T,D,Q=null,J=null,j=0,St=0){let Dt,At,Pt,Ht,te,fe,kt,le,ze,Se=T.isCompressedTexture?T.mipmaps[St]:T.image;if(Q!==null)Dt=Q.max.x-Q.min.x,At=Q.max.y-Q.min.y,Pt=Q.isBox3?Q.max.z-Q.min.z:1,Ht=Q.min.x,te=Q.min.y,fe=Q.isBox3?Q.min.z:0;else{let xe=Math.pow(2,-j);Dt=Math.floor(Se.width*xe),At=Math.floor(Se.height*xe),T.isDataArrayTexture?Pt=Se.depth:T.isData3DTexture?Pt=Math.floor(Se.depth*xe):Pt=1,Ht=0,te=0,fe=0}J!==null?(kt=J.x,le=J.y,ze=J.z):(kt=0,le=0,ze=0);let Te=ft.convert(D.format),Xe=ft.convert(D.type),Bt;D.isData3DTexture?(ne.setTexture3D(D,0),Bt=H.TEXTURE_3D):D.isDataArrayTexture||D.isCompressedArrayTexture?(ne.setTexture2DArray(D,0),Bt=H.TEXTURE_2D_ARRAY):(ne.setTexture2D(D,0),Bt=H.TEXTURE_2D),Et.activeTexture(H.TEXTURE0),Et.pixelStorei(H.UNPACK_FLIP_Y_WEBGL,D.flipY),Et.pixelStorei(H.UNPACK_PREMULTIPLY_ALPHA_WEBGL,D.premultiplyAlpha),Et.pixelStorei(H.UNPACK_ALIGNMENT,D.unpackAlignment);let Ge=Et.getParameter(H.UNPACK_ROW_LENGTH),Me=Et.getParameter(H.UNPACK_IMAGE_HEIGHT),bi=Et.getParameter(H.UNPACK_SKIP_PIXELS),He=Et.getParameter(H.UNPACK_SKIP_ROWS),gs=Et.getParameter(H.UNPACK_SKIP_IMAGES);Et.pixelStorei(H.UNPACK_ROW_LENGTH,Se.width),Et.pixelStorei(H.UNPACK_IMAGE_HEIGHT,Se.height),Et.pixelStorei(H.UNPACK_SKIP_PIXELS,Ht),Et.pixelStorei(H.UNPACK_SKIP_ROWS,te),Et.pixelStorei(H.UNPACK_SKIP_IMAGES,fe);let Jn=T.isDataArrayTexture||T.isData3DTexture,Si=D.isDataArrayTexture||D.isData3DTexture;if(T.isDepthTexture){let xe=$t.get(T),je=$t.get(D),Ln=$t.get(xe.__renderTarget),Le=$t.get(je.__renderTarget);Et.bindFramebuffer(H.READ_FRAMEBUFFER,Ln.__webglFramebuffer),Et.bindFramebuffer(H.DRAW_FRAMEBUFFER,Le.__webglFramebuffer);for(let Ye=0;Ye<Pt;Ye++)Jn&&(H.framebufferTextureLayer(H.READ_FRAMEBUFFER,H.COLOR_ATTACHMENT0,$t.get(T).__webglTexture,j,fe+Ye),H.framebufferTextureLayer(H.DRAW_FRAMEBUFFER,H.COLOR_ATTACHMENT0,$t.get(D).__webglTexture,St,ze+Ye)),H.blitFramebuffer(Ht,te,Ht+Dt,te+At,kt,le,kt+Dt,le+At,H.DEPTH_BUFFER_BIT,H.NEAREST);Et.bindFramebuffer(H.READ_FRAMEBUFFER,null),Et.bindFramebuffer(H.DRAW_FRAMEBUFFER,null)}else if(j!==0||T.isRenderTargetTexture||$t.has(T)){let xe=$t.get(T),je=$t.get(D);Et.bindFramebuffer(H.READ_FRAMEBUFFER,C),Et.bindFramebuffer(H.DRAW_FRAMEBUFFER,B);for(let Ln=0;Ln<Pt;Ln++)Jn?H.framebufferTextureLayer(H.READ_FRAMEBUFFER,H.COLOR_ATTACHMENT0,xe.__webglTexture,j,fe+Ln):H.framebufferTexture2D(H.READ_FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_2D,xe.__webglTexture,j),Si?H.framebufferTextureLayer(H.DRAW_FRAMEBUFFER,H.COLOR_ATTACHMENT0,je.__webglTexture,St,ze+Ln):H.framebufferTexture2D(H.DRAW_FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_2D,je.__webglTexture,St),j!==0?H.blitFramebuffer(Ht,te,Ht+Dt,te+At,kt,le,kt+Dt,le+At,H.COLOR_BUFFER_BIT,H.NEAREST):Si?H.copyTexSubImage3D(Bt,St,kt,le,ze+Ln,Ht,te,Dt,At):H.copyTexSubImage2D(Bt,St,kt,le,Ht,te,Dt,At);Et.bindFramebuffer(H.READ_FRAMEBUFFER,null),Et.bindFramebuffer(H.DRAW_FRAMEBUFFER,null)}else Si?T.isDataTexture||T.isData3DTexture?H.texSubImage3D(Bt,St,kt,le,ze,Dt,At,Pt,Te,Xe,Se.data):D.isCompressedArrayTexture?H.compressedTexSubImage3D(Bt,St,kt,le,ze,Dt,At,Pt,Te,Se.data):H.texSubImage3D(Bt,St,kt,le,ze,Dt,At,Pt,Te,Xe,Se):T.isDataTexture?H.texSubImage2D(H.TEXTURE_2D,St,kt,le,Dt,At,Te,Xe,Se.data):T.isCompressedTexture?H.compressedTexSubImage2D(H.TEXTURE_2D,St,kt,le,Se.width,Se.height,Te,Se.data):H.texSubImage2D(H.TEXTURE_2D,St,kt,le,Dt,At,Te,Xe,Se);Et.pixelStorei(H.UNPACK_ROW_LENGTH,Ge),Et.pixelStorei(H.UNPACK_IMAGE_HEIGHT,Me),Et.pixelStorei(H.UNPACK_SKIP_PIXELS,bi),Et.pixelStorei(H.UNPACK_SKIP_ROWS,He),Et.pixelStorei(H.UNPACK_SKIP_IMAGES,gs),St===0&&D.generateMipmaps===!0&&D.mipmapsAutoUpdate===!0&&H.generateMipmap(Bt),Et.unbindTexture()},this.initRenderTarget=function(T){$t.get(T).__webglFramebuffer===void 0&&ne.setupRenderTarget(T)},this.initTexture=function(T){T.isCubeTexture?ne.setTextureCube(T,0):T.isData3DTexture?ne.setTexture3D(T,0):T.isDataArrayTexture||T.isCompressedArrayTexture?ne.setTexture2DArray(T,0):ne.setTexture2D(T,0),Et.unbindTexture()},this.resetState=function(){O=0,G=0,Y=null,Et.reset(),_t.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Hn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=pe._getDrawingBufferColorSpace(t),e.unpackColorSpace=pe._getUnpackColorSpace()}};var fo=new X;function Wn(s,t,e,n,i,r){let o=2*Math.PI*i/4,a=Math.max(r-2*i,0),c=Math.PI/4;fo.copy(t),fo[n]=0,fo.normalize();let l=.5*o/(o+a),h=1-fo.angleTo(s)/c;return Math.sign(fo[e])===1?h*l:a/(o+a)+l+l*(1-h)}var po=class s extends ei{constructor(t=1,e=1,n=1,i=2,r=.1){let o=i*2+1;if(r=Math.min(t/2,e/2,n/2,r),super(1,1,1,o,o,o),this.type="RoundedBoxGeometry",this.parameters={width:t,height:e,depth:n,segments:i,radius:r},o===1)return;let a=this.toNonIndexed();this.index=null,this.attributes.position=a.attributes.position,this.attributes.normal=a.attributes.normal,this.attributes.uv=a.attributes.uv;let c=new X,l=new X,h=new X(t,e,n).divideScalar(2).subScalar(r),d=this.attributes.position.array,u=this.attributes.normal.array,f=this.attributes.uv.array,g=d.length/6,_=new X,p=.5/o;for(let m=0,x=0;m<d.length;m+=3,x+=2)switch(c.fromArray(d,m),l.copy(c),l.x-=Math.sign(l.x)*p,l.y-=Math.sign(l.y)*p,l.z-=Math.sign(l.z)*p,l.normalize(),d[m+0]=h.x*Math.sign(c.x)+l.x*r,d[m+1]=h.y*Math.sign(c.y)+l.y*r,d[m+2]=h.z*Math.sign(c.z)+l.z*r,u[m+0]=l.x,u[m+1]=l.y,u[m+2]=l.z,Math.floor(m/g)){case 0:_.set(1,0,0),f[x+0]=Wn(_,l,"z","y",r,n),f[x+1]=1-Wn(_,l,"y","z",r,e);break;case 1:_.set(-1,0,0),f[x+0]=1-Wn(_,l,"z","y",r,n),f[x+1]=1-Wn(_,l,"y","z",r,e);break;case 2:_.set(0,1,0),f[x+0]=1-Wn(_,l,"x","z",r,t),f[x+1]=Wn(_,l,"z","x",r,n);break;case 3:_.set(0,-1,0),f[x+0]=1-Wn(_,l,"x","z",r,t),f[x+1]=1-Wn(_,l,"z","x",r,n);break;case 4:_.set(0,0,1),f[x+0]=1-Wn(_,l,"x","y",r,t),f[x+1]=1-Wn(_,l,"y","x",r,e);break;case 5:_.set(0,0,-1),f[x+0]=Wn(_,l,"x","y",r,t),f[x+1]=1-Wn(_,l,"y","x",r,e);break}}static fromJSON(t){return new s(t.width,t.height,t.depth,t.segments,t.radius)}};var hs=class s{constructor(t){t===void 0&&(t=[0,0,0,0,0,0,0,0,0]),this.elements=t}identity(){let t=this.elements;t[0]=1,t[1]=0,t[2]=0,t[3]=0,t[4]=1,t[5]=0,t[6]=0,t[7]=0,t[8]=1}setZero(){let t=this.elements;t[0]=0,t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[5]=0,t[6]=0,t[7]=0,t[8]=0}setTrace(t){let e=this.elements;e[0]=t.x,e[4]=t.y,e[8]=t.z}getTrace(t){t===void 0&&(t=new R);let e=this.elements;return t.x=e[0],t.y=e[4],t.z=e[8],t}vmult(t,e){e===void 0&&(e=new R);let n=this.elements,i=t.x,r=t.y,o=t.z;return e.x=n[0]*i+n[1]*r+n[2]*o,e.y=n[3]*i+n[4]*r+n[5]*o,e.z=n[6]*i+n[7]*r+n[8]*o,e}smult(t){for(let e=0;e<this.elements.length;e++)this.elements[e]*=t}mmult(t,e){e===void 0&&(e=new s);let n=this.elements,i=t.elements,r=e.elements,o=n[0],a=n[1],c=n[2],l=n[3],h=n[4],d=n[5],u=n[6],f=n[7],g=n[8],_=i[0],p=i[1],m=i[2],x=i[3],w=i[4],v=i[5],b=i[6],M=i[7],y=i[8];return r[0]=o*_+a*x+c*b,r[1]=o*p+a*w+c*M,r[2]=o*m+a*v+c*y,r[3]=l*_+h*x+d*b,r[4]=l*p+h*w+d*M,r[5]=l*m+h*v+d*y,r[6]=u*_+f*x+g*b,r[7]=u*p+f*w+g*M,r[8]=u*m+f*v+g*y,e}scale(t,e){e===void 0&&(e=new s);let n=this.elements,i=e.elements;for(let r=0;r!==3;r++)i[3*r+0]=t.x*n[3*r+0],i[3*r+1]=t.y*n[3*r+1],i[3*r+2]=t.z*n[3*r+2];return e}solve(t,e){e===void 0&&(e=new R);let n=3,i=4,r=[],o,a;for(o=0;o<n*i;o++)r.push(0);for(o=0;o<3;o++)for(a=0;a<3;a++)r[o+i*a]=this.elements[o+3*a];r[3]=t.x,r[7]=t.y,r[11]=t.z;let c=3,l=c,h,d=4,u;do{if(o=l-c,r[o+i*o]===0){for(a=o+1;a<l;a++)if(r[o+i*a]!==0){h=d;do u=d-h,r[u+i*o]+=r[u+i*a];while(--h);break}}if(r[o+i*o]!==0)for(a=o+1;a<l;a++){let f=r[o+i*a]/r[o+i*o];h=d;do u=d-h,r[u+i*a]=u<=o?0:r[u+i*a]-r[u+i*o]*f;while(--h)}}while(--c);if(e.z=r[2*i+3]/r[2*i+2],e.y=(r[1*i+3]-r[1*i+2]*e.z)/r[1*i+1],e.x=(r[0*i+3]-r[0*i+2]*e.z-r[0*i+1]*e.y)/r[0*i+0],isNaN(e.x)||isNaN(e.y)||isNaN(e.z)||e.x===1/0||e.y===1/0||e.z===1/0)throw`Could not solve equation! Got x=[${e.toString()}], b=[${t.toString()}], A=[${this.toString()}]`;return e}e(t,e,n){if(n===void 0)return this.elements[e+3*t];this.elements[e+3*t]=n}copy(t){for(let e=0;e<t.elements.length;e++)this.elements[e]=t.elements[e];return this}toString(){let t="";for(let n=0;n<9;n++)t+=this.elements[n]+",";return t}reverse(t){t===void 0&&(t=new s);let e=3,n=6,i=gy,r,o;for(r=0;r<3;r++)for(o=0;o<3;o++)i[r+n*o]=this.elements[r+3*o];i[3]=1,i[9]=0,i[15]=0,i[4]=0,i[10]=1,i[16]=0,i[5]=0,i[11]=0,i[17]=1;let a=3,c=a,l,h=n,d;do{if(r=c-a,i[r+n*r]===0){for(o=r+1;o<c;o++)if(i[r+n*o]!==0){l=h;do d=h-l,i[d+n*r]+=i[d+n*o];while(--l);break}}if(i[r+n*r]!==0)for(o=r+1;o<c;o++){let u=i[r+n*o]/i[r+n*r];l=h;do d=h-l,i[d+n*o]=d<=r?0:i[d+n*o]-i[d+n*r]*u;while(--l)}}while(--a);r=2;do{o=r-1;do{let u=i[r+n*o]/i[r+n*r];l=n;do d=n-l,i[d+n*o]=i[d+n*o]-i[d+n*r]*u;while(--l)}while(o--)}while(--r);r=2;do{let u=1/i[r+n*r];l=n;do d=n-l,i[d+n*r]=i[d+n*r]*u;while(--l)}while(r--);r=2;do{o=2;do{if(d=i[e+o+n*r],isNaN(d)||d===1/0)throw`Could not reverse! A=[${this.toString()}]`;t.e(r,o,d)}while(o--)}while(r--);return t}setRotationFromQuaternion(t){let e=t.x,n=t.y,i=t.z,r=t.w,o=e+e,a=n+n,c=i+i,l=e*o,h=e*a,d=e*c,u=n*a,f=n*c,g=i*c,_=r*o,p=r*a,m=r*c,x=this.elements;return x[0]=1-(u+g),x[1]=h-m,x[2]=d+p,x[3]=h+m,x[4]=1-(l+g),x[5]=f-_,x[6]=d-p,x[7]=f+_,x[8]=1-(l+u),this}transpose(t){t===void 0&&(t=new s);let e=this.elements,n=t.elements,i;return n[0]=e[0],n[4]=e[4],n[8]=e[8],i=e[1],n[1]=e[3],n[3]=i,i=e[2],n[2]=e[6],n[6]=i,i=e[5],n[5]=e[7],n[7]=i,t}},gy=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],R=class s{constructor(t,e,n){t===void 0&&(t=0),e===void 0&&(e=0),n===void 0&&(n=0),this.x=t,this.y=e,this.z=n}cross(t,e){e===void 0&&(e=new s);let n=t.x,i=t.y,r=t.z,o=this.x,a=this.y,c=this.z;return e.x=a*r-c*i,e.y=c*n-o*r,e.z=o*i-a*n,e}set(t,e,n){return this.x=t,this.y=e,this.z=n,this}setZero(){this.x=this.y=this.z=0}vadd(t,e){if(e)e.x=t.x+this.x,e.y=t.y+this.y,e.z=t.z+this.z;else return new s(this.x+t.x,this.y+t.y,this.z+t.z)}vsub(t,e){if(e)e.x=this.x-t.x,e.y=this.y-t.y,e.z=this.z-t.z;else return new s(this.x-t.x,this.y-t.y,this.z-t.z)}crossmat(){return new hs([0,-this.z,this.y,this.z,0,-this.x,-this.y,this.x,0])}normalize(){let t=this.x,e=this.y,n=this.z,i=Math.sqrt(t*t+e*e+n*n);if(i>0){let r=1/i;this.x*=r,this.y*=r,this.z*=r}else this.x=0,this.y=0,this.z=0;return i}unit(t){t===void 0&&(t=new s);let e=this.x,n=this.y,i=this.z,r=Math.sqrt(e*e+n*n+i*i);return r>0?(r=1/r,t.x=e*r,t.y=n*r,t.z=i*r):(t.x=1,t.y=0,t.z=0),t}length(){let t=this.x,e=this.y,n=this.z;return Math.sqrt(t*t+e*e+n*n)}lengthSquared(){return this.dot(this)}distanceTo(t){let e=this.x,n=this.y,i=this.z,r=t.x,o=t.y,a=t.z;return Math.sqrt((r-e)*(r-e)+(o-n)*(o-n)+(a-i)*(a-i))}distanceSquared(t){let e=this.x,n=this.y,i=this.z,r=t.x,o=t.y,a=t.z;return(r-e)*(r-e)+(o-n)*(o-n)+(a-i)*(a-i)}scale(t,e){e===void 0&&(e=new s);let n=this.x,i=this.y,r=this.z;return e.x=t*n,e.y=t*i,e.z=t*r,e}vmul(t,e){return e===void 0&&(e=new s),e.x=t.x*this.x,e.y=t.y*this.y,e.z=t.z*this.z,e}addScaledVector(t,e,n){return n===void 0&&(n=new s),n.x=this.x+t*e.x,n.y=this.y+t*e.y,n.z=this.z+t*e.z,n}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}isZero(){return this.x===0&&this.y===0&&this.z===0}negate(t){return t===void 0&&(t=new s),t.x=-this.x,t.y=-this.y,t.z=-this.z,t}tangents(t,e){let n=this.length();if(n>0){let i=xy,r=1/n;i.set(this.x*r,this.y*r,this.z*r);let o=yy;Math.abs(i.x)<.9?(o.set(1,0,0),i.cross(o,t)):(o.set(0,1,0),i.cross(o,t)),i.cross(t,e)}else t.set(1,0,0),e.set(0,1,0)}toString(){return`${this.x},${this.y},${this.z}`}toArray(){return[this.x,this.y,this.z]}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}lerp(t,e,n){let i=this.x,r=this.y,o=this.z;n.x=i+(t.x-i)*e,n.y=r+(t.y-r)*e,n.z=o+(t.z-o)*e}almostEquals(t,e){return e===void 0&&(e=1e-6),!(Math.abs(this.x-t.x)>e||Math.abs(this.y-t.y)>e||Math.abs(this.z-t.z)>e)}almostZero(t){return t===void 0&&(t=1e-6),!(Math.abs(this.x)>t||Math.abs(this.y)>t||Math.abs(this.z)>t)}isAntiparallelTo(t,e){return this.negate(kd),kd.almostEquals(t,e)}clone(){return new s(this.x,this.y,this.z)}};R.ZERO=new R(0,0,0);R.UNIT_X=new R(1,0,0);R.UNIT_Y=new R(0,1,0);R.UNIT_Z=new R(0,0,1);var xy=new R,yy=new R,kd=new R,On=class s{constructor(t){t===void 0&&(t={}),this.lowerBound=new R,this.upperBound=new R,t.lowerBound&&this.lowerBound.copy(t.lowerBound),t.upperBound&&this.upperBound.copy(t.upperBound)}setFromPoints(t,e,n,i){let r=this.lowerBound,o=this.upperBound,a=n;r.copy(t[0]),a&&a.vmult(r,r),o.copy(r);for(let c=1;c<t.length;c++){let l=t[c];a&&(a.vmult(l,Vd),l=Vd),l.x>o.x&&(o.x=l.x),l.x<r.x&&(r.x=l.x),l.y>o.y&&(o.y=l.y),l.y<r.y&&(r.y=l.y),l.z>o.z&&(o.z=l.z),l.z<r.z&&(r.z=l.z)}return e&&(e.vadd(r,r),e.vadd(o,o)),i&&(r.x-=i,r.y-=i,r.z-=i,o.x+=i,o.y+=i,o.z+=i),this}copy(t){return this.lowerBound.copy(t.lowerBound),this.upperBound.copy(t.upperBound),this}clone(){return new s().copy(this)}extend(t){this.lowerBound.x=Math.min(this.lowerBound.x,t.lowerBound.x),this.upperBound.x=Math.max(this.upperBound.x,t.upperBound.x),this.lowerBound.y=Math.min(this.lowerBound.y,t.lowerBound.y),this.upperBound.y=Math.max(this.upperBound.y,t.upperBound.y),this.lowerBound.z=Math.min(this.lowerBound.z,t.lowerBound.z),this.upperBound.z=Math.max(this.upperBound.z,t.upperBound.z)}overlaps(t){let e=this.lowerBound,n=this.upperBound,i=t.lowerBound,r=t.upperBound,o=i.x<=n.x&&n.x<=r.x||e.x<=r.x&&r.x<=n.x,a=i.y<=n.y&&n.y<=r.y||e.y<=r.y&&r.y<=n.y,c=i.z<=n.z&&n.z<=r.z||e.z<=r.z&&r.z<=n.z;return o&&a&&c}volume(){let t=this.lowerBound,e=this.upperBound;return(e.x-t.x)*(e.y-t.y)*(e.z-t.z)}contains(t){let e=this.lowerBound,n=this.upperBound,i=t.lowerBound,r=t.upperBound;return e.x<=i.x&&n.x>=r.x&&e.y<=i.y&&n.y>=r.y&&e.z<=i.z&&n.z>=r.z}getCorners(t,e,n,i,r,o,a,c){let l=this.lowerBound,h=this.upperBound;t.copy(l),e.set(h.x,l.y,l.z),n.set(h.x,h.y,l.z),i.set(l.x,h.y,h.z),r.set(h.x,l.y,h.z),o.set(l.x,h.y,l.z),a.set(l.x,l.y,h.z),c.copy(h)}toLocalFrame(t,e){let n=Gd,i=n[0],r=n[1],o=n[2],a=n[3],c=n[4],l=n[5],h=n[6],d=n[7];this.getCorners(i,r,o,a,c,l,h,d);for(let u=0;u!==8;u++){let f=n[u];t.pointToLocal(f,f)}return e.setFromPoints(n)}toWorldFrame(t,e){let n=Gd,i=n[0],r=n[1],o=n[2],a=n[3],c=n[4],l=n[5],h=n[6],d=n[7];this.getCorners(i,r,o,a,c,l,h,d);for(let u=0;u!==8;u++){let f=n[u];t.pointToWorld(f,f)}return e.setFromPoints(n)}overlapsRay(t){let{direction:e,from:n}=t,i=1/e.x,r=1/e.y,o=1/e.z,a=(this.lowerBound.x-n.x)*i,c=(this.upperBound.x-n.x)*i,l=(this.lowerBound.y-n.y)*r,h=(this.upperBound.y-n.y)*r,d=(this.lowerBound.z-n.z)*o,u=(this.upperBound.z-n.z)*o,f=Math.max(Math.max(Math.min(a,c),Math.min(l,h)),Math.min(d,u)),g=Math.min(Math.min(Math.max(a,c),Math.max(l,h)),Math.max(d,u));return!(g<0||f>g)}},Vd=new R,Gd=[new R,new R,new R,new R,new R,new R,new R,new R],Tl=class{constructor(){this.matrix=[]}get(t,e){let{index:n}=t,{index:i}=e;if(i>n){let r=i;i=n,n=r}return this.matrix[(n*(n+1)>>1)+i-1]}set(t,e,n){let{index:i}=t,{index:r}=e;if(r>i){let o=r;r=i,i=o}this.matrix[(i*(i+1)>>1)+r-1]=n?1:0}reset(){for(let t=0,e=this.matrix.length;t!==e;t++)this.matrix[t]=0}setNumObjects(t){this.matrix.length=t*(t-1)>>1}},Cl=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;return n[t]===void 0&&(n[t]=[]),n[t].includes(e)||n[t].push(e),this}hasEventListener(t,e){if(this._listeners===void 0)return!1;let n=this._listeners;return!!(n[t]!==void 0&&n[t].includes(e))}hasAnyEventListener(t){return this._listeners===void 0?!1:this._listeners[t]!==void 0}removeEventListener(t,e){if(this._listeners===void 0)return this;let n=this._listeners;if(n[t]===void 0)return this;let i=n[t].indexOf(e);return i!==-1&&n[t].splice(i,1),this}dispatchEvent(t){if(this._listeners===void 0)return this;let n=this._listeners[t.type];if(n!==void 0){t.target=this;for(let i=0,r=n.length;i<r;i++)n[i].call(this,t)}return this}},hn=class s{constructor(t,e,n,i){t===void 0&&(t=0),e===void 0&&(e=0),n===void 0&&(n=0),i===void 0&&(i=1),this.x=t,this.y=e,this.z=n,this.w=i}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}toString(){return`${this.x},${this.y},${this.z},${this.w}`}toArray(){return[this.x,this.y,this.z,this.w]}setFromAxisAngle(t,e){let n=Math.sin(e*.5);return this.x=t.x*n,this.y=t.y*n,this.z=t.z*n,this.w=Math.cos(e*.5),this}toAxisAngle(t){t===void 0&&(t=new R),this.normalize();let e=2*Math.acos(this.w),n=Math.sqrt(1-this.w*this.w);return n<.001?(t.x=this.x,t.y=this.y,t.z=this.z):(t.x=this.x/n,t.y=this.y/n,t.z=this.z/n),[t,e]}setFromVectors(t,e){if(t.isAntiparallelTo(e)){let n=_y,i=vy;t.tangents(n,i),this.setFromAxisAngle(n,Math.PI)}else{let n=t.cross(e);this.x=n.x,this.y=n.y,this.z=n.z,this.w=Math.sqrt(t.length()**2*e.length()**2)+t.dot(e),this.normalize()}return this}mult(t,e){e===void 0&&(e=new s);let n=this.x,i=this.y,r=this.z,o=this.w,a=t.x,c=t.y,l=t.z,h=t.w;return e.x=n*h+o*a+i*l-r*c,e.y=i*h+o*c+r*a-n*l,e.z=r*h+o*l+n*c-i*a,e.w=o*h-n*a-i*c-r*l,e}inverse(t){t===void 0&&(t=new s);let e=this.x,n=this.y,i=this.z,r=this.w;this.conjugate(t);let o=1/(e*e+n*n+i*i+r*r);return t.x*=o,t.y*=o,t.z*=o,t.w*=o,t}conjugate(t){return t===void 0&&(t=new s),t.x=-this.x,t.y=-this.y,t.z=-this.z,t.w=this.w,t}normalize(){let t=Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w);return t===0?(this.x=0,this.y=0,this.z=0,this.w=0):(t=1/t,this.x*=t,this.y*=t,this.z*=t,this.w*=t),this}normalizeFast(){let t=(3-(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w))/2;return t===0?(this.x=0,this.y=0,this.z=0,this.w=0):(this.x*=t,this.y*=t,this.z*=t,this.w*=t),this}vmult(t,e){e===void 0&&(e=new R);let n=t.x,i=t.y,r=t.z,o=this.x,a=this.y,c=this.z,l=this.w,h=l*n+a*r-c*i,d=l*i+c*n-o*r,u=l*r+o*i-a*n,f=-o*n-a*i-c*r;return e.x=h*l+f*-o+d*-c-u*-a,e.y=d*l+f*-a+u*-o-h*-c,e.z=u*l+f*-c+h*-a-d*-o,e}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w,this}toEuler(t,e){e===void 0&&(e="YZX");let n,i,r,o=this.x,a=this.y,c=this.z,l=this.w;switch(e){case"YZX":let h=o*a+c*l;if(h>.499&&(n=2*Math.atan2(o,l),i=Math.PI/2,r=0),h<-.499&&(n=-2*Math.atan2(o,l),i=-Math.PI/2,r=0),n===void 0){let d=o*o,u=a*a,f=c*c;n=Math.atan2(2*a*l-2*o*c,1-2*u-2*f),i=Math.asin(2*h),r=Math.atan2(2*o*l-2*a*c,1-2*d-2*f)}break;default:throw new Error(`Euler order ${e} not supported yet.`)}t.y=n,t.z=i,t.x=r}setFromEuler(t,e,n,i){i===void 0&&(i="XYZ");let r=Math.cos(t/2),o=Math.cos(e/2),a=Math.cos(n/2),c=Math.sin(t/2),l=Math.sin(e/2),h=Math.sin(n/2);return i==="XYZ"?(this.x=c*o*a+r*l*h,this.y=r*l*a-c*o*h,this.z=r*o*h+c*l*a,this.w=r*o*a-c*l*h):i==="YXZ"?(this.x=c*o*a+r*l*h,this.y=r*l*a-c*o*h,this.z=r*o*h-c*l*a,this.w=r*o*a+c*l*h):i==="ZXY"?(this.x=c*o*a-r*l*h,this.y=r*l*a+c*o*h,this.z=r*o*h+c*l*a,this.w=r*o*a-c*l*h):i==="ZYX"?(this.x=c*o*a-r*l*h,this.y=r*l*a+c*o*h,this.z=r*o*h-c*l*a,this.w=r*o*a+c*l*h):i==="YZX"?(this.x=c*o*a+r*l*h,this.y=r*l*a+c*o*h,this.z=r*o*h-c*l*a,this.w=r*o*a-c*l*h):i==="XZY"&&(this.x=c*o*a-r*l*h,this.y=r*l*a-c*o*h,this.z=r*o*h+c*l*a,this.w=r*o*a+c*l*h),this}clone(){return new s(this.x,this.y,this.z,this.w)}slerp(t,e,n){n===void 0&&(n=new s);let i=this.x,r=this.y,o=this.z,a=this.w,c=t.x,l=t.y,h=t.z,d=t.w,u,f,g,_,p;return f=i*c+r*l+o*h+a*d,f<0&&(f=-f,c=-c,l=-l,h=-h,d=-d),1-f>1e-6?(u=Math.acos(f),g=Math.sin(u),_=Math.sin((1-e)*u)/g,p=Math.sin(e*u)/g):(_=1-e,p=e),n.x=_*i+p*c,n.y=_*r+p*l,n.z=_*o+p*h,n.w=_*a+p*d,n}integrate(t,e,n,i){i===void 0&&(i=new s);let r=t.x*n.x,o=t.y*n.y,a=t.z*n.z,c=this.x,l=this.y,h=this.z,d=this.w,u=e*.5;return i.x+=u*(r*d+o*h-a*l),i.y+=u*(o*d+a*c-r*h),i.z+=u*(a*d+r*l-o*c),i.w+=u*(-r*c-o*l-a*h),i}},_y=new R,vy=new R,My={SPHERE:1,PLANE:2,BOX:4,COMPOUND:8,CONVEXPOLYHEDRON:16,HEIGHTFIELD:32,PARTICLE:64,CYLINDER:128,TRIMESH:256},Gt=class s{constructor(t){t===void 0&&(t={}),this.id=s.idCounter++,this.type=t.type||0,this.boundingSphereRadius=0,this.collisionResponse=t.collisionResponse?t.collisionResponse:!0,this.collisionFilterGroup=t.collisionFilterGroup!==void 0?t.collisionFilterGroup:1,this.collisionFilterMask=t.collisionFilterMask!==void 0?t.collisionFilterMask:-1,this.material=t.material?t.material:null,this.body=null}updateBoundingSphereRadius(){throw`computeBoundingSphereRadius() not implemented for shape type ${this.type}`}volume(){throw`volume() not implemented for shape type ${this.type}`}calculateLocalInertia(t,e){throw`calculateLocalInertia() not implemented for shape type ${this.type}`}calculateWorldAABB(t,e,n,i){throw`calculateWorldAABB() not implemented for shape type ${this.type}`}};Gt.idCounter=0;Gt.types=My;var Ee=class s{constructor(t){t===void 0&&(t={}),this.position=new R,this.quaternion=new hn,t.position&&this.position.copy(t.position),t.quaternion&&this.quaternion.copy(t.quaternion)}pointToLocal(t,e){return s.pointToLocalFrame(this.position,this.quaternion,t,e)}pointToWorld(t,e){return s.pointToWorldFrame(this.position,this.quaternion,t,e)}vectorToWorldFrame(t,e){return e===void 0&&(e=new R),this.quaternion.vmult(t,e),e}static pointToLocalFrame(t,e,n,i){return i===void 0&&(i=new R),n.vsub(t,i),e.conjugate(Hd),Hd.vmult(i,i),i}static pointToWorldFrame(t,e,n,i){return i===void 0&&(i=new R),e.vmult(n,i),i.vadd(t,i),i}static vectorToWorldFrame(t,e,n){return n===void 0&&(n=new R),t.vmult(e,n),n}static vectorToLocalFrame(t,e,n,i){return i===void 0&&(i=new R),e.w*=-1,e.vmult(n,i),e.w*=-1,i}},Hd=new hn,Mh=class s extends Gt{constructor(t){t===void 0&&(t={});let{vertices:e=[],faces:n=[],normals:i=[],axes:r,boundingSphereRadius:o}=t;super({type:Gt.types.CONVEXPOLYHEDRON}),this.vertices=e,this.faces=n,this.faceNormals=i,this.faceNormals.length===0&&this.computeNormals(),o?this.boundingSphereRadius=o:this.updateBoundingSphereRadius(),this.worldVertices=[],this.worldVerticesNeedsUpdate=!0,this.worldFaceNormals=[],this.worldFaceNormalsNeedsUpdate=!0,this.uniqueAxes=r?r.slice():null,this.uniqueEdges=[],this.computeEdges()}computeEdges(){let t=this.faces,e=this.vertices,n=this.uniqueEdges;n.length=0;let i=new R;for(let r=0;r!==t.length;r++){let o=t[r],a=o.length;for(let c=0;c!==a;c++){let l=(c+1)%a;e[o[c]].vsub(e[o[l]],i),i.normalize();let h=!1;for(let d=0;d!==n.length;d++)if(n[d].almostEquals(i)||n[d].almostEquals(i)){h=!0;break}h||n.push(i.clone())}}}computeNormals(){this.faceNormals.length=this.faces.length;for(let t=0;t<this.faces.length;t++){for(let i=0;i<this.faces[t].length;i++)if(!this.vertices[this.faces[t][i]])throw new Error(`Vertex ${this.faces[t][i]} not found!`);let e=this.faceNormals[t]||new R;this.getFaceNormal(t,e),e.negate(e),this.faceNormals[t]=e;let n=this.vertices[this.faces[t][0]];if(e.dot(n)<0){console.error(`.faceNormals[${t}] = Vec3(${e.toString()}) looks like it points into the shape? The vertices follow. Make sure they are ordered CCW around the normal, using the right hand rule.`);for(let i=0;i<this.faces[t].length;i++)console.warn(`.vertices[${this.faces[t][i]}] = Vec3(${this.vertices[this.faces[t][i]].toString()})`)}}}getFaceNormal(t,e){let n=this.faces[t],i=this.vertices[n[0]],r=this.vertices[n[1]],o=this.vertices[n[2]];s.computeNormal(i,r,o,e)}static computeNormal(t,e,n,i){let r=new R,o=new R;e.vsub(t,o),n.vsub(e,r),r.cross(o,i),i.isZero()||i.normalize()}clipAgainstHull(t,e,n,i,r,o,a,c,l){let h=new R,d=-1,u=-Number.MAX_VALUE;for(let g=0;g<n.faces.length;g++){h.copy(n.faceNormals[g]),r.vmult(h,h);let _=h.dot(o);_>u&&(u=_,d=g)}let f=[];for(let g=0;g<n.faces[d].length;g++){let _=n.vertices[n.faces[d][g]],p=new R;p.copy(_),r.vmult(p,p),i.vadd(p,p),f.push(p)}d>=0&&this.clipFaceAgainstHull(o,t,e,f,a,c,l)}findSeparatingAxis(t,e,n,i,r,o,a,c){let l=new R,h=new R,d=new R,u=new R,f=new R,g=new R,_=Number.MAX_VALUE,p=this;if(p.uniqueAxes)for(let m=0;m!==p.uniqueAxes.length;m++){n.vmult(p.uniqueAxes[m],l);let x=p.testSepAxis(l,t,e,n,i,r);if(x===!1)return!1;x<_&&(_=x,o.copy(l))}else{let m=a?a.length:p.faces.length;for(let x=0;x<m;x++){let w=a?a[x]:x;l.copy(p.faceNormals[w]),n.vmult(l,l);let v=p.testSepAxis(l,t,e,n,i,r);if(v===!1)return!1;v<_&&(_=v,o.copy(l))}}if(t.uniqueAxes)for(let m=0;m!==t.uniqueAxes.length;m++){r.vmult(t.uniqueAxes[m],h);let x=p.testSepAxis(h,t,e,n,i,r);if(x===!1)return!1;x<_&&(_=x,o.copy(h))}else{let m=c?c.length:t.faces.length;for(let x=0;x<m;x++){let w=c?c[x]:x;h.copy(t.faceNormals[w]),r.vmult(h,h);let v=p.testSepAxis(h,t,e,n,i,r);if(v===!1)return!1;v<_&&(_=v,o.copy(h))}}for(let m=0;m!==p.uniqueEdges.length;m++){n.vmult(p.uniqueEdges[m],u);for(let x=0;x!==t.uniqueEdges.length;x++)if(r.vmult(t.uniqueEdges[x],f),u.cross(f,g),!g.almostZero()){g.normalize();let w=p.testSepAxis(g,t,e,n,i,r);if(w===!1)return!1;w<_&&(_=w,o.copy(g))}}return i.vsub(e,d),d.dot(o)>0&&o.negate(o),!0}testSepAxis(t,e,n,i,r,o){let a=this;s.project(a,t,n,i,mh),s.project(e,t,r,o,gh);let c=mh[0],l=mh[1],h=gh[0],d=gh[1];if(c<d||h<l)return!1;let u=c-d,f=h-l;return u<f?u:f}calculateLocalInertia(t,e){let n=new R,i=new R;this.computeLocalAABB(i,n);let r=n.x-i.x,o=n.y-i.y,a=n.z-i.z;e.x=1/12*t*(2*o*2*o+2*a*2*a),e.y=1/12*t*(2*r*2*r+2*a*2*a),e.z=1/12*t*(2*o*2*o+2*r*2*r)}getPlaneConstantOfFace(t){let e=this.faces[t],n=this.faceNormals[t],i=this.vertices[e[0]];return-n.dot(i)}clipFaceAgainstHull(t,e,n,i,r,o,a){let c=new R,l=new R,h=new R,d=new R,u=new R,f=new R,g=new R,_=new R,p=this,m=[],x=i,w=m,v=-1,b=Number.MAX_VALUE;for(let N=0;N<p.faces.length;N++){c.copy(p.faceNormals[N]),n.vmult(c,c);let F=c.dot(t);F<b&&(b=F,v=N)}if(v<0)return;let M=p.faces[v];M.connectedFaces=[];for(let N=0;N<p.faces.length;N++)for(let F=0;F<p.faces[N].length;F++)M.indexOf(p.faces[N][F])!==-1&&N!==v&&M.connectedFaces.indexOf(N)===-1&&M.connectedFaces.push(N);let y=M.length;for(let N=0;N<y;N++){let F=p.vertices[M[N]],U=p.vertices[M[(N+1)%y]];F.vsub(U,l),h.copy(l),n.vmult(h,h),e.vadd(h,h),d.copy(this.faceNormals[v]),n.vmult(d,d),e.vadd(d,d),h.cross(d,u),u.negate(u),f.copy(F),n.vmult(f,f),e.vadd(f,f);let L=M.connectedFaces[N];g.copy(this.faceNormals[L]);let C=this.getPlaneConstantOfFace(L);_.copy(g),n.vmult(_,_);let B=C-_.dot(e);for(this.clipFaceAgainstPlane(x,w,_,B);x.length;)x.shift();for(;w.length;)x.push(w.shift())}g.copy(this.faceNormals[v]);let A=this.getPlaneConstantOfFace(v);_.copy(g),n.vmult(_,_);let k=A-_.dot(e);for(let N=0;N<x.length;N++){let F=_.dot(x[N])+k;if(F<=r&&(console.log(`clamped: depth=${F} to minDist=${r}`),F=r),F<=o){let U=x[N];if(F<=1e-6){let L={point:U,normal:_,depth:F};a.push(L)}}}}clipFaceAgainstPlane(t,e,n,i){let r,o,a=t.length;if(a<2)return e;let c=t[t.length-1],l=t[0];r=n.dot(c)+i;for(let h=0;h<a;h++){if(l=t[h],o=n.dot(l)+i,r<0)if(o<0){let d=new R;d.copy(l),e.push(d)}else{let d=new R;c.lerp(l,r/(r-o),d),e.push(d)}else if(o<0){let d=new R;c.lerp(l,r/(r-o),d),e.push(d),e.push(l)}c=l,r=o}return e}computeWorldVertices(t,e){for(;this.worldVertices.length<this.vertices.length;)this.worldVertices.push(new R);let n=this.vertices,i=this.worldVertices;for(let r=0;r!==this.vertices.length;r++)e.vmult(n[r],i[r]),t.vadd(i[r],i[r]);this.worldVerticesNeedsUpdate=!1}computeLocalAABB(t,e){let n=this.vertices;t.set(Number.MAX_VALUE,Number.MAX_VALUE,Number.MAX_VALUE),e.set(-Number.MAX_VALUE,-Number.MAX_VALUE,-Number.MAX_VALUE);for(let i=0;i<this.vertices.length;i++){let r=n[i];r.x<t.x?t.x=r.x:r.x>e.x&&(e.x=r.x),r.y<t.y?t.y=r.y:r.y>e.y&&(e.y=r.y),r.z<t.z?t.z=r.z:r.z>e.z&&(e.z=r.z)}}computeWorldFaceNormals(t){let e=this.faceNormals.length;for(;this.worldFaceNormals.length<e;)this.worldFaceNormals.push(new R);let n=this.faceNormals,i=this.worldFaceNormals;for(let r=0;r!==e;r++)t.vmult(n[r],i[r]);this.worldFaceNormalsNeedsUpdate=!1}updateBoundingSphereRadius(){let t=0,e=this.vertices;for(let n=0;n!==e.length;n++){let i=e[n].lengthSquared();i>t&&(t=i)}this.boundingSphereRadius=Math.sqrt(t)}calculateWorldAABB(t,e,n,i){let r=this.vertices,o,a,c,l,h,d,u=new R;for(let f=0;f<r.length;f++){u.copy(r[f]),e.vmult(u,u),t.vadd(u,u);let g=u;(o===void 0||g.x<o)&&(o=g.x),(l===void 0||g.x>l)&&(l=g.x),(a===void 0||g.y<a)&&(a=g.y),(h===void 0||g.y>h)&&(h=g.y),(c===void 0||g.z<c)&&(c=g.z),(d===void 0||g.z>d)&&(d=g.z)}n.set(o,a,c),i.set(l,h,d)}volume(){return 4*Math.PI*this.boundingSphereRadius/3}getAveragePointLocal(t){t===void 0&&(t=new R);let e=this.vertices;for(let n=0;n<e.length;n++)t.vadd(e[n],t);return t.scale(1/e.length,t),t}transformAllPoints(t,e){let n=this.vertices.length,i=this.vertices;if(e){for(let r=0;r<n;r++){let o=i[r];e.vmult(o,o)}for(let r=0;r<this.faceNormals.length;r++){let o=this.faceNormals[r];e.vmult(o,o)}}if(t)for(let r=0;r<n;r++){let o=i[r];o.vadd(t,o)}}pointIsInside(t){let e=this.vertices,n=this.faces,i=this.faceNormals,r=null,o=new R;this.getAveragePointLocal(o);for(let a=0;a<this.faces.length;a++){let c=i[a],l=e[n[a][0]],h=new R;t.vsub(l,h);let d=c.dot(h),u=new R;o.vsub(l,u);let f=c.dot(u);if(d<0&&f>0||d>0&&f<0)return!1}return r?1:-1}static project(t,e,n,i,r){let o=t.vertices.length,a=Sy,c=0,l=0,h=wy,d=t.vertices;h.setZero(),Ee.vectorToLocalFrame(n,i,e,a),Ee.pointToLocalFrame(n,i,h,h);let u=h.dot(a);l=c=d[0].dot(a);for(let f=1;f<o;f++){let g=d[f].dot(a);g>c&&(c=g),g<l&&(l=g)}if(l-=u,c-=u,l>c){let f=l;l=c,c=f}r[0]=c,r[1]=l}},mh=[],gh=[],by=new R,Sy=new R,wy=new R,gr=class s extends Gt{constructor(t){super({type:Gt.types.BOX}),this.halfExtents=t,this.convexPolyhedronRepresentation=null,this.updateConvexPolyhedronRepresentation(),this.updateBoundingSphereRadius()}updateConvexPolyhedronRepresentation(){let t=this.halfExtents.x,e=this.halfExtents.y,n=this.halfExtents.z,i=R,r=[new i(-t,-e,-n),new i(t,-e,-n),new i(t,e,-n),new i(-t,e,-n),new i(-t,-e,n),new i(t,-e,n),new i(t,e,n),new i(-t,e,n)],o=[[3,2,1,0],[4,5,6,7],[5,4,0,1],[2,3,7,6],[0,4,7,3],[1,2,6,5]],a=[new i(0,0,1),new i(0,1,0),new i(1,0,0)],c=new Mh({vertices:r,faces:o,axes:a});this.convexPolyhedronRepresentation=c,c.material=this.material}calculateLocalInertia(t,e){return e===void 0&&(e=new R),s.calculateInertia(this.halfExtents,t,e),e}static calculateInertia(t,e,n){let i=t;n.x=1/12*e*(2*i.y*2*i.y+2*i.z*2*i.z),n.y=1/12*e*(2*i.x*2*i.x+2*i.z*2*i.z),n.z=1/12*e*(2*i.y*2*i.y+2*i.x*2*i.x)}getSideNormals(t,e){let n=t,i=this.halfExtents;if(n[0].set(i.x,0,0),n[1].set(0,i.y,0),n[2].set(0,0,i.z),n[3].set(-i.x,0,0),n[4].set(0,-i.y,0),n[5].set(0,0,-i.z),e!==void 0)for(let r=0;r!==n.length;r++)e.vmult(n[r],n[r]);return n}volume(){return 8*this.halfExtents.x*this.halfExtents.y*this.halfExtents.z}updateBoundingSphereRadius(){this.boundingSphereRadius=this.halfExtents.length()}forEachWorldCorner(t,e,n){let i=this.halfExtents,r=[[i.x,i.y,i.z],[-i.x,i.y,i.z],[-i.x,-i.y,i.z],[-i.x,-i.y,-i.z],[i.x,-i.y,-i.z],[i.x,i.y,-i.z],[-i.x,i.y,-i.z],[i.x,-i.y,i.z]];for(let o=0;o<r.length;o++)cs.set(r[o][0],r[o][1],r[o][2]),e.vmult(cs,cs),t.vadd(cs,cs),n(cs.x,cs.y,cs.z)}calculateWorldAABB(t,e,n,i){let r=this.halfExtents;_i[0].set(r.x,r.y,r.z),_i[1].set(-r.x,r.y,r.z),_i[2].set(-r.x,-r.y,r.z),_i[3].set(-r.x,-r.y,-r.z),_i[4].set(r.x,-r.y,-r.z),_i[5].set(r.x,r.y,-r.z),_i[6].set(-r.x,r.y,-r.z),_i[7].set(r.x,-r.y,r.z);let o=_i[0];e.vmult(o,o),t.vadd(o,o),i.copy(o),n.copy(o);for(let a=1;a<8;a++){let c=_i[a];e.vmult(c,c),t.vadd(c,c);let l=c.x,h=c.y,d=c.z;l>i.x&&(i.x=l),h>i.y&&(i.y=h),d>i.z&&(i.z=d),l<n.x&&(n.x=l),h<n.y&&(n.y=h),d<n.z&&(n.z=d)}}},cs=new R,_i=[new R,new R,new R,new R,new R,new R,new R,new R],Ph={DYNAMIC:1,STATIC:2,KINEMATIC:4},Fh={AWAKE:0,SLEEPY:1,SLEEPING:2},ce=class s extends Cl{constructor(t){t===void 0&&(t={}),super(),this.id=s.idCounter++,this.index=-1,this.world=null,this.vlambda=new R,this.collisionFilterGroup=typeof t.collisionFilterGroup=="number"?t.collisionFilterGroup:1,this.collisionFilterMask=typeof t.collisionFilterMask=="number"?t.collisionFilterMask:-1,this.collisionResponse=typeof t.collisionResponse=="boolean"?t.collisionResponse:!0,this.position=new R,this.previousPosition=new R,this.interpolatedPosition=new R,this.initPosition=new R,t.position&&(this.position.copy(t.position),this.previousPosition.copy(t.position),this.interpolatedPosition.copy(t.position),this.initPosition.copy(t.position)),this.velocity=new R,t.velocity&&this.velocity.copy(t.velocity),this.initVelocity=new R,this.force=new R;let e=typeof t.mass=="number"?t.mass:0;this.mass=e,this.invMass=e>0?1/e:0,this.material=t.material||null,this.linearDamping=typeof t.linearDamping=="number"?t.linearDamping:.01,this.type=e<=0?s.STATIC:s.DYNAMIC,typeof t.type==typeof s.STATIC&&(this.type=t.type),this.allowSleep=typeof t.allowSleep<"u"?t.allowSleep:!0,this.sleepState=s.AWAKE,this.sleepSpeedLimit=typeof t.sleepSpeedLimit<"u"?t.sleepSpeedLimit:.1,this.sleepTimeLimit=typeof t.sleepTimeLimit<"u"?t.sleepTimeLimit:1,this.timeLastSleepy=0,this.wakeUpAfterNarrowphase=!1,this.torque=new R,this.quaternion=new hn,this.initQuaternion=new hn,this.previousQuaternion=new hn,this.interpolatedQuaternion=new hn,t.quaternion&&(this.quaternion.copy(t.quaternion),this.initQuaternion.copy(t.quaternion),this.previousQuaternion.copy(t.quaternion),this.interpolatedQuaternion.copy(t.quaternion)),this.angularVelocity=new R,t.angularVelocity&&this.angularVelocity.copy(t.angularVelocity),this.initAngularVelocity=new R,this.shapes=[],this.shapeOffsets=[],this.shapeOrientations=[],this.inertia=new R,this.invInertia=new R,this.invInertiaWorld=new hs,this.invMassSolve=0,this.invInertiaSolve=new R,this.invInertiaWorldSolve=new hs,this.fixedRotation=typeof t.fixedRotation<"u"?t.fixedRotation:!1,this.angularDamping=typeof t.angularDamping<"u"?t.angularDamping:.01,this.linearFactor=new R(1,1,1),t.linearFactor&&this.linearFactor.copy(t.linearFactor),this.angularFactor=new R(1,1,1),t.angularFactor&&this.angularFactor.copy(t.angularFactor),this.aabb=new On,this.aabbNeedsUpdate=!0,this.boundingRadius=0,this.wlambda=new R,this.isTrigger=!!t.isTrigger,t.shape&&this.addShape(t.shape),this.updateMassProperties()}wakeUp(){let t=this.sleepState;this.sleepState=s.AWAKE,this.wakeUpAfterNarrowphase=!1,t===s.SLEEPING&&this.dispatchEvent(s.wakeupEvent)}sleep(){this.sleepState=s.SLEEPING,this.velocity.set(0,0,0),this.angularVelocity.set(0,0,0),this.wakeUpAfterNarrowphase=!1}sleepTick(t){if(this.allowSleep){let e=this.sleepState,n=this.velocity.lengthSquared()+this.angularVelocity.lengthSquared(),i=this.sleepSpeedLimit**2;e===s.AWAKE&&n<i?(this.sleepState=s.SLEEPY,this.timeLastSleepy=t,this.dispatchEvent(s.sleepyEvent)):e===s.SLEEPY&&n>i?this.wakeUp():e===s.SLEEPY&&t-this.timeLastSleepy>this.sleepTimeLimit&&(this.sleep(),this.dispatchEvent(s.sleepEvent))}}updateSolveMassProperties(){this.sleepState===s.SLEEPING||this.type===s.KINEMATIC?(this.invMassSolve=0,this.invInertiaSolve.setZero(),this.invInertiaWorldSolve.setZero()):(this.invMassSolve=this.invMass,this.invInertiaSolve.copy(this.invInertia),this.invInertiaWorldSolve.copy(this.invInertiaWorld))}pointToLocalFrame(t,e){return e===void 0&&(e=new R),t.vsub(this.position,e),this.quaternion.conjugate().vmult(e,e),e}vectorToLocalFrame(t,e){return e===void 0&&(e=new R),this.quaternion.conjugate().vmult(t,e),e}pointToWorldFrame(t,e){return e===void 0&&(e=new R),this.quaternion.vmult(t,e),e.vadd(this.position,e),e}vectorToWorldFrame(t,e){return e===void 0&&(e=new R),this.quaternion.vmult(t,e),e}addShape(t,e,n){let i=new R,r=new hn;return e&&i.copy(e),n&&r.copy(n),this.shapes.push(t),this.shapeOffsets.push(i),this.shapeOrientations.push(r),this.updateMassProperties(),this.updateBoundingRadius(),this.aabbNeedsUpdate=!0,t.body=this,this}removeShape(t){let e=this.shapes.indexOf(t);return e===-1?(console.warn("Shape does not belong to the body"),this):(this.shapes.splice(e,1),this.shapeOffsets.splice(e,1),this.shapeOrientations.splice(e,1),this.updateMassProperties(),this.updateBoundingRadius(),this.aabbNeedsUpdate=!0,t.body=null,this)}updateBoundingRadius(){let t=this.shapes,e=this.shapeOffsets,n=t.length,i=0;for(let r=0;r!==n;r++){let o=t[r];o.updateBoundingSphereRadius();let a=e[r].length(),c=o.boundingSphereRadius;a+c>i&&(i=a+c)}this.boundingRadius=i}updateAABB(){let t=this.shapes,e=this.shapeOffsets,n=this.shapeOrientations,i=t.length,r=Ey,o=Ay,a=this.quaternion,c=this.aabb,l=Ty;for(let h=0;h!==i;h++){let d=t[h];a.vmult(e[h],r),r.vadd(this.position,r),a.mult(n[h],o),d.calculateWorldAABB(r,o,l.lowerBound,l.upperBound),h===0?c.copy(l):c.extend(l)}this.aabbNeedsUpdate=!1}updateInertiaWorld(t){let e=this.invInertia;if(!(e.x===e.y&&e.y===e.z&&!t)){let n=Cy,i=Ry;n.setRotationFromQuaternion(this.quaternion),n.transpose(i),n.scale(e,n),n.mmult(i,this.invInertiaWorld)}}applyForce(t,e){if(e===void 0&&(e=new R),this.type!==s.DYNAMIC)return;this.sleepState===s.SLEEPING&&this.wakeUp();let n=Py;e.cross(t,n),this.force.vadd(t,this.force),this.torque.vadd(n,this.torque)}applyLocalForce(t,e){if(e===void 0&&(e=new R),this.type!==s.DYNAMIC)return;let n=Fy,i=Ly;this.vectorToWorldFrame(t,n),this.vectorToWorldFrame(e,i),this.applyForce(n,i)}applyTorque(t){this.type===s.DYNAMIC&&(this.sleepState===s.SLEEPING&&this.wakeUp(),this.torque.vadd(t,this.torque))}applyImpulse(t,e){if(e===void 0&&(e=new R),this.type!==s.DYNAMIC)return;this.sleepState===s.SLEEPING&&this.wakeUp();let n=e,i=Dy;i.copy(t),i.scale(this.invMass,i),this.velocity.vadd(i,this.velocity);let r=Ny;n.cross(t,r),this.invInertiaWorld.vmult(r,r),this.angularVelocity.vadd(r,this.angularVelocity)}applyLocalImpulse(t,e){if(e===void 0&&(e=new R),this.type!==s.DYNAMIC)return;let n=By,i=Uy;this.vectorToWorldFrame(t,n),this.vectorToWorldFrame(e,i),this.applyImpulse(n,i)}updateMassProperties(){let t=Oy;this.invMass=this.mass>0?1/this.mass:0;let e=this.inertia,n=this.fixedRotation;this.updateAABB(),t.set((this.aabb.upperBound.x-this.aabb.lowerBound.x)/2,(this.aabb.upperBound.y-this.aabb.lowerBound.y)/2,(this.aabb.upperBound.z-this.aabb.lowerBound.z)/2),gr.calculateInertia(t,this.mass,e),this.invInertia.set(e.x>0&&!n?1/e.x:0,e.y>0&&!n?1/e.y:0,e.z>0&&!n?1/e.z:0),this.updateInertiaWorld(!0)}getVelocityAtWorldPoint(t,e){let n=new R;return t.vsub(this.position,n),this.angularVelocity.cross(n,e),this.velocity.vadd(e,e),e}integrate(t,e,n){if(this.previousPosition.copy(this.position),this.previousQuaternion.copy(this.quaternion),!(this.type===s.DYNAMIC||this.type===s.KINEMATIC)||this.sleepState===s.SLEEPING)return;let i=this.velocity,r=this.angularVelocity,o=this.position,a=this.force,c=this.torque,l=this.quaternion,h=this.invMass,d=this.invInertiaWorld,u=this.linearFactor,f=h*t;i.x+=a.x*f*u.x,i.y+=a.y*f*u.y,i.z+=a.z*f*u.z;let g=d.elements,_=this.angularFactor,p=c.x*_.x,m=c.y*_.y,x=c.z*_.z;r.x+=t*(g[0]*p+g[1]*m+g[2]*x),r.y+=t*(g[3]*p+g[4]*m+g[5]*x),r.z+=t*(g[6]*p+g[7]*m+g[8]*x),o.x+=i.x*t,o.y+=i.y*t,o.z+=i.z*t,l.integrate(this.angularVelocity,t,this.angularFactor,l),e&&(n?l.normalizeFast():l.normalize()),this.aabbNeedsUpdate=!0,this.updateInertiaWorld()}};ce.idCounter=0;ce.COLLIDE_EVENT_NAME="collide";ce.DYNAMIC=Ph.DYNAMIC;ce.STATIC=Ph.STATIC;ce.KINEMATIC=Ph.KINEMATIC;ce.AWAKE=Fh.AWAKE;ce.SLEEPY=Fh.SLEEPY;ce.SLEEPING=Fh.SLEEPING;ce.wakeupEvent={type:"wakeup"};ce.sleepyEvent={type:"sleepy"};ce.sleepEvent={type:"sleep"};var Ey=new R,Ay=new hn,Ty=new On,Cy=new hs,Ry=new hs,Iy=new hs,Py=new R,Fy=new R,Ly=new R,Dy=new R,Ny=new R,By=new R,Uy=new R,Oy=new R,Rl=class{constructor(){this.world=null,this.useBoundingBoxes=!1,this.dirty=!0}collisionPairs(t,e,n){throw new Error("collisionPairs not implemented for this BroadPhase class!")}needBroadphaseCollision(t,e){return!((t.collisionFilterGroup&e.collisionFilterMask)===0||(e.collisionFilterGroup&t.collisionFilterMask)===0||((t.type&ce.STATIC)!==0||t.sleepState===ce.SLEEPING)&&((e.type&ce.STATIC)!==0||e.sleepState===ce.SLEEPING))}intersectionTest(t,e,n,i){this.useBoundingBoxes?this.doBoundingBoxBroadphase(t,e,n,i):this.doBoundingSphereBroadphase(t,e,n,i)}doBoundingSphereBroadphase(t,e,n,i){let r=zy;e.position.vsub(t.position,r);let o=(t.boundingRadius+e.boundingRadius)**2;r.lengthSquared()<o&&(n.push(t),i.push(e))}doBoundingBoxBroadphase(t,e,n,i){t.aabbNeedsUpdate&&t.updateAABB(),e.aabbNeedsUpdate&&e.updateAABB(),t.aabb.overlaps(e.aabb)&&(n.push(t),i.push(e))}makePairsUnique(t,e){let n=ky,i=Vy,r=Gy,o=t.length;for(let a=0;a!==o;a++)i[a]=t[a],r[a]=e[a];t.length=0,e.length=0;for(let a=0;a!==o;a++){let c=i[a].id,l=r[a].id,h=c<l?`${c},${l}`:`${l},${c}`;n[h]=a,n.keys.push(h)}for(let a=0;a!==n.keys.length;a++){let c=n.keys.pop(),l=n[c];t.push(i[l]),e.push(r[l]),delete n[c]}}setWorld(t){}static boundingSphereCheck(t,e){let n=new R;t.position.vsub(e.position,n);let i=t.shapes[0],r=e.shapes[0];return Math.pow(i.boundingSphereRadius+r.boundingSphereRadius,2)>n.lengthSquared()}aabbQuery(t,e,n){return console.warn(".aabbQuery is not implemented in this Broadphase subclass."),[]}},zy=new R;new R;new hn;new R;var ky={keys:[]},Vy=[],Gy=[];new R;var J1=new R;new R;var bh=class extends Rl{constructor(){super()}collisionPairs(t,e,n){let i=t.bodies,r=i.length,o,a;for(let c=0;c!==r;c++)for(let l=0;l!==c;l++)o=i[c],a=i[l],this.needBroadphaseCollision(o,a)&&this.intersectionTest(o,a,e,n)}aabbQuery(t,e,n){n===void 0&&(n=[]);for(let i=0;i<t.bodies.length;i++){let r=t.bodies[i];r.aabbNeedsUpdate&&r.updateAABB(),r.aabb.overlaps(e)&&n.push(r)}return n}},xr=class{constructor(){this.rayFromWorld=new R,this.rayToWorld=new R,this.hitNormalWorld=new R,this.hitPointWorld=new R,this.hasHit=!1,this.shape=null,this.body=null,this.hitFaceIndex=-1,this.distance=-1,this.shouldStop=!1}reset(){this.rayFromWorld.setZero(),this.rayToWorld.setZero(),this.hitNormalWorld.setZero(),this.hitPointWorld.setZero(),this.hasHit=!1,this.shape=null,this.body=null,this.hitFaceIndex=-1,this.distance=-1,this.shouldStop=!1}abort(){this.shouldStop=!0}set(t,e,n,i,r,o,a){this.rayFromWorld.copy(t),this.rayToWorld.copy(e),this.hitNormalWorld.copy(n),this.hitPointWorld.copy(i),this.shape=r,this.body=o,this.distance=a}},ef,nf,sf,rf,of,af,lf,Lh={CLOSEST:1,ANY:2,ALL:4};ef=Gt.types.SPHERE;nf=Gt.types.PLANE;sf=Gt.types.BOX;rf=Gt.types.CYLINDER;of=Gt.types.CONVEXPOLYHEDRON;af=Gt.types.HEIGHTFIELD;lf=Gt.types.TRIMESH;var qn=class s{get[ef](){return this._intersectSphere}get[nf](){return this._intersectPlane}get[sf](){return this._intersectBox}get[rf](){return this._intersectConvex}get[of](){return this._intersectConvex}get[af](){return this._intersectHeightfield}get[lf](){return this._intersectTrimesh}constructor(t,e){t===void 0&&(t=new R),e===void 0&&(e=new R),this.from=t.clone(),this.to=e.clone(),this.direction=new R,this.precision=1e-4,this.checkCollisionResponse=!0,this.skipBackfaces=!1,this.collisionFilterMask=-1,this.collisionFilterGroup=-1,this.mode=s.ANY,this.result=new xr,this.hasHit=!1,this.callback=n=>{}}intersectWorld(t,e){return this.mode=e.mode||s.ANY,this.result=e.result||new xr,this.skipBackfaces=!!e.skipBackfaces,this.collisionFilterMask=typeof e.collisionFilterMask<"u"?e.collisionFilterMask:-1,this.collisionFilterGroup=typeof e.collisionFilterGroup<"u"?e.collisionFilterGroup:-1,this.checkCollisionResponse=typeof e.checkCollisionResponse<"u"?e.checkCollisionResponse:!0,e.from&&this.from.copy(e.from),e.to&&this.to.copy(e.to),this.callback=e.callback||(()=>{}),this.hasHit=!1,this.result.reset(),this.updateDirection(),this.getAABB(Wd),xh.length=0,t.broadphase.aabbQuery(t,Wd,xh),this.intersectBodies(xh),this.hasHit}intersectBody(t,e){e&&(this.result=e,this.updateDirection());let n=this.checkCollisionResponse;if(n&&!t.collisionResponse||(this.collisionFilterGroup&t.collisionFilterMask)===0||(t.collisionFilterGroup&this.collisionFilterMask)===0)return;let i=Hy,r=Wy;for(let o=0,a=t.shapes.length;o<a;o++){let c=t.shapes[o];if(!(n&&!c.collisionResponse)&&(t.quaternion.mult(t.shapeOrientations[o],r),t.quaternion.vmult(t.shapeOffsets[o],i),i.vadd(t.position,i),this.intersectShape(c,r,i,t),this.result.shouldStop))break}}intersectBodies(t,e){e&&(this.result=e,this.updateDirection());for(let n=0,i=t.length;!this.result.shouldStop&&n<i;n++)this.intersectBody(t[n])}updateDirection(){this.to.vsub(this.from,this.direction),this.direction.normalize()}intersectShape(t,e,n,i){let r=this.from;if(o_(r,this.direction,n)>t.boundingSphereRadius)return;let a=this[t.type];a&&a.call(this,t,e,n,i,t)}_intersectBox(t,e,n,i,r){return this._intersectConvex(t.convexPolyhedronRepresentation,e,n,i,r)}_intersectPlane(t,e,n,i,r){let o=this.from,a=this.to,c=this.direction,l=new R(0,0,1);e.vmult(l,l);let h=new R;o.vsub(n,h);let d=h.dot(l);a.vsub(n,h);let u=h.dot(l);if(d*u>0||o.distanceTo(a)<d)return;let f=l.dot(c);if(Math.abs(f)<this.precision)return;let g=new R,_=new R,p=new R;o.vsub(n,g);let m=-l.dot(g)/f;c.scale(m,_),o.vadd(_,p),this.reportIntersection(l,p,r,i,-1)}getAABB(t){let{lowerBound:e,upperBound:n}=t,i=this.to,r=this.from;e.x=Math.min(i.x,r.x),e.y=Math.min(i.y,r.y),e.z=Math.min(i.z,r.z),n.x=Math.max(i.x,r.x),n.y=Math.max(i.y,r.y),n.z=Math.max(i.z,r.z)}_intersectHeightfield(t,e,n,i,r){t.data,t.elementSize;let o=qy;o.from.copy(this.from),o.to.copy(this.to),Ee.pointToLocalFrame(n,e,o.from,o.from),Ee.pointToLocalFrame(n,e,o.to,o.to),o.updateDirection();let a=Xy,c,l,h,d;c=l=0,h=d=t.data.length-1;let u=new On;o.getAABB(u),t.getIndexOfPosition(u.lowerBound.x,u.lowerBound.y,a,!0),c=Math.max(c,a[0]),l=Math.max(l,a[1]),t.getIndexOfPosition(u.upperBound.x,u.upperBound.y,a,!0),h=Math.min(h,a[0]+1),d=Math.min(d,a[1]+1);for(let f=c;f<h;f++)for(let g=l;g<d;g++){if(this.result.shouldStop)return;if(t.getAabbAtIndex(f,g,u),!!u.overlapsRay(o)){if(t.getConvexTrianglePillar(f,g,!1),Ee.pointToWorldFrame(n,e,t.pillarOffset,bl),this._intersectConvex(t.pillarConvex,e,bl,i,r,qd),this.result.shouldStop)return;t.getConvexTrianglePillar(f,g,!0),Ee.pointToWorldFrame(n,e,t.pillarOffset,bl),this._intersectConvex(t.pillarConvex,e,bl,i,r,qd)}}}_intersectSphere(t,e,n,i,r){let o=this.from,a=this.to,c=t.radius,l=(a.x-o.x)**2+(a.y-o.y)**2+(a.z-o.z)**2,h=2*((a.x-o.x)*(o.x-n.x)+(a.y-o.y)*(o.y-n.y)+(a.z-o.z)*(o.z-n.z)),d=(o.x-n.x)**2+(o.y-n.y)**2+(o.z-n.z)**2-c**2,u=h**2-4*l*d,f=Yy,g=$y;if(!(u<0))if(u===0)o.lerp(a,u,f),f.vsub(n,g),g.normalize(),this.reportIntersection(g,f,r,i,-1);else{let _=(-h-Math.sqrt(u))/(2*l),p=(-h+Math.sqrt(u))/(2*l);if(_>=0&&_<=1&&(o.lerp(a,_,f),f.vsub(n,g),g.normalize(),this.reportIntersection(g,f,r,i,-1)),this.result.shouldStop)return;p>=0&&p<=1&&(o.lerp(a,p,f),f.vsub(n,g),g.normalize(),this.reportIntersection(g,f,r,i,-1))}}_intersectConvex(t,e,n,i,r,o){let a=Jy,c=Xd,l=o&&o.faceList||null,h=t.faces,d=t.vertices,u=t.faceNormals,f=this.direction,g=this.from,_=this.to,p=g.distanceTo(_),m=l?l.length:h.length,x=this.result;for(let w=0;!x.shouldStop&&w<m;w++){let v=l?l[w]:w,b=h[v],M=u[v],y=e,A=n;c.copy(d[b[0]]),y.vmult(c,c),c.vadd(A,c),c.vsub(g,c),y.vmult(M,a);let k=f.dot(a);if(Math.abs(k)<this.precision)continue;let N=a.dot(c)/k;if(!(N<0)){f.scale(N,Pn),Pn.vadd(g,Pn),oi.copy(d[b[0]]),y.vmult(oi,oi),A.vadd(oi,oi);for(let F=1;!x.shouldStop&&F<b.length-1;F++){vi.copy(d[b[F]]),Mi.copy(d[b[F+1]]),y.vmult(vi,vi),y.vmult(Mi,Mi),A.vadd(vi,vi),A.vadd(Mi,Mi);let U=Pn.distanceTo(g);!(s.pointInTriangle(Pn,oi,vi,Mi)||s.pointInTriangle(Pn,vi,oi,Mi))||U>p||this.reportIntersection(a,Pn,r,i,v)}}}}_intersectTrimesh(t,e,n,i,r,o){let a=Ky,c=s_,l=r_,h=Xd,d=Qy,u=t_,f=e_,g=i_,_=n_,p=t.indices;t.vertices;let m=this.from,x=this.to,w=this.direction;l.position.copy(n),l.quaternion.copy(e),Ee.vectorToLocalFrame(n,e,w,d),Ee.pointToLocalFrame(n,e,m,u),Ee.pointToLocalFrame(n,e,x,f),f.x*=t.scale.x,f.y*=t.scale.y,f.z*=t.scale.z,u.x*=t.scale.x,u.y*=t.scale.y,u.z*=t.scale.z,f.vsub(u,d),d.normalize();let v=u.distanceSquared(f);t.tree.rayQuery(this,l,c);for(let b=0,M=c.length;!this.result.shouldStop&&b!==M;b++){let y=c[b];t.getNormal(y,a),t.getVertex(p[y*3],oi),oi.vsub(u,h);let A=d.dot(a),k=a.dot(h)/A;if(k<0)continue;d.scale(k,Pn),Pn.vadd(u,Pn),t.getVertex(p[y*3+1],vi),t.getVertex(p[y*3+2],Mi);let N=Pn.distanceSquared(u);!(s.pointInTriangle(Pn,vi,oi,Mi)||s.pointInTriangle(Pn,oi,vi,Mi))||N>v||(Ee.vectorToWorldFrame(e,a,_),Ee.pointToWorldFrame(n,e,Pn,g),this.reportIntersection(_,g,r,i,y))}c.length=0}reportIntersection(t,e,n,i,r){let o=this.from,a=this.to,c=o.distanceTo(e),l=this.result;if(!(this.skipBackfaces&&t.dot(this.direction)>0))switch(l.hitFaceIndex=typeof r<"u"?r:-1,this.mode){case s.ALL:this.hasHit=!0,l.set(o,a,t,e,n,i,c),l.hasHit=!0,this.callback(l);break;case s.CLOSEST:(c<l.distance||!l.hasHit)&&(this.hasHit=!0,l.hasHit=!0,l.set(o,a,t,e,n,i,c));break;case s.ANY:this.hasHit=!0,l.hasHit=!0,l.set(o,a,t,e,n,i,c),l.shouldStop=!0;break}}static pointInTriangle(t,e,n,i){i.vsub(e,Rs),n.vsub(e,mo),t.vsub(e,yh);let r=Rs.dot(Rs),o=Rs.dot(mo),a=Rs.dot(yh),c=mo.dot(mo),l=mo.dot(yh),h,d;return(h=c*a-o*l)>=0&&(d=r*l-o*a)>=0&&h+d<r*c-o*o}};qn.CLOSEST=Lh.CLOSEST;qn.ANY=Lh.ANY;qn.ALL=Lh.ALL;var Wd=new On,xh=[],mo=new R,yh=new R,Hy=new R,Wy=new hn,Pn=new R,oi=new R,vi=new R,Mi=new R;new R;new xr;var qd={faceList:[0]},bl=new R,qy=new qn,Xy=[],Yy=new R,$y=new R,Jy=new R,Zy=new R,jy=new R,Xd=new R,Ky=new R,Qy=new R,t_=new R,e_=new R,n_=new R,i_=new R;new On;var s_=[],r_=new Ee,Rs=new R,Sl=new R;function o_(s,t,e){e.vsub(s,Rs);let n=Rs.dot(t);return t.scale(n,Sl),Sl.vadd(s,Sl),e.distanceTo(Sl)}var Il=class s extends Rl{static checkBounds(t,e,n){let i,r;n===0?(i=t.position.x,r=e.position.x):n===1?(i=t.position.y,r=e.position.y):n===2&&(i=t.position.z,r=e.position.z);let o=t.boundingRadius,a=e.boundingRadius,c=i+o;return r-a<c}static insertionSortX(t){for(let e=1,n=t.length;e<n;e++){let i=t[e],r;for(r=e-1;r>=0&&!(t[r].aabb.lowerBound.x<=i.aabb.lowerBound.x);r--)t[r+1]=t[r];t[r+1]=i}return t}static insertionSortY(t){for(let e=1,n=t.length;e<n;e++){let i=t[e],r;for(r=e-1;r>=0&&!(t[r].aabb.lowerBound.y<=i.aabb.lowerBound.y);r--)t[r+1]=t[r];t[r+1]=i}return t}static insertionSortZ(t){for(let e=1,n=t.length;e<n;e++){let i=t[e],r;for(r=e-1;r>=0&&!(t[r].aabb.lowerBound.z<=i.aabb.lowerBound.z);r--)t[r+1]=t[r];t[r+1]=i}return t}constructor(t){super(),this.axisList=[],this.world=null,this.axisIndex=0;let e=this.axisList;this._addBodyHandler=n=>{e.push(n.body)},this._removeBodyHandler=n=>{let i=e.indexOf(n.body);i!==-1&&e.splice(i,1)},t&&this.setWorld(t)}setWorld(t){this.axisList.length=0;for(let e=0;e<t.bodies.length;e++)this.axisList.push(t.bodies[e]);t.removeEventListener("addBody",this._addBodyHandler),t.removeEventListener("removeBody",this._removeBodyHandler),t.addEventListener("addBody",this._addBodyHandler),t.addEventListener("removeBody",this._removeBodyHandler),this.world=t,this.dirty=!0}collisionPairs(t,e,n){let i=this.axisList,r=i.length,o=this.axisIndex,a,c;for(this.dirty&&(this.sortList(),this.dirty=!1),a=0;a!==r;a++){let l=i[a];for(c=a+1;c<r;c++){let h=i[c];if(this.needBroadphaseCollision(l,h)){if(!s.checkBounds(l,h,o))break;this.intersectionTest(l,h,e,n)}}}}sortList(){let t=this.axisList,e=this.axisIndex,n=t.length;for(let i=0;i!==n;i++){let r=t[i];r.aabbNeedsUpdate&&r.updateAABB()}e===0?s.insertionSortX(t):e===1?s.insertionSortY(t):e===2&&s.insertionSortZ(t)}autoDetectAxis(){let t=0,e=0,n=0,i=0,r=0,o=0,a=this.axisList,c=a.length,l=1/c;for(let f=0;f!==c;f++){let g=a[f],_=g.position.x;t+=_,e+=_*_;let p=g.position.y;n+=p,i+=p*p;let m=g.position.z;r+=m,o+=m*m}let h=e-t*t*l,d=i-n*n*l,u=o-r*r*l;h>d?h>u?this.axisIndex=0:this.axisIndex=2:d>u?this.axisIndex=1:this.axisIndex=2}aabbQuery(t,e,n){n===void 0&&(n=[]),this.dirty&&(this.sortList(),this.dirty=!1);let i=this.axisIndex,r="x";i===1&&(r="y"),i===2&&(r="z");let o=this.axisList;e.lowerBound[r],e.upperBound[r];for(let a=0;a<o.length;a++){let c=o[a];c.aabbNeedsUpdate&&c.updateAABB(),c.aabb.overlaps(e)&&n.push(c)}return n}},Pl=class{static defaults(t,e){t===void 0&&(t={});for(let n in e)n in t||(t[n]=e[n]);return t}},Sh=class s{constructor(t,e,n){n===void 0&&(n={}),n=Pl.defaults(n,{collideConnected:!0,wakeUpBodies:!0}),this.equations=[],this.bodyA=t,this.bodyB=e,this.id=s.idCounter++,this.collideConnected=n.collideConnected,n.wakeUpBodies&&(t&&t.wakeUp(),e&&e.wakeUp())}update(){throw new Error("method update() not implmemented in this Constraint subclass!")}enable(){let t=this.equations;for(let e=0;e<t.length;e++)t[e].enabled=!0}disable(){let t=this.equations;for(let e=0;e<t.length;e++)t[e].enabled=!1}};Sh.idCounter=0;var Fl=class{constructor(){this.spatial=new R,this.rotational=new R}multiplyElement(t){return t.spatial.dot(this.spatial)+t.rotational.dot(this.rotational)}multiplyVectors(t,e){return t.dot(this.spatial)+e.dot(this.rotational)}},_o=class s{constructor(t,e,n,i){n===void 0&&(n=-1e6),i===void 0&&(i=1e6),this.id=s.idCounter++,this.minForce=n,this.maxForce=i,this.bi=t,this.bj=e,this.a=0,this.b=0,this.eps=0,this.jacobianElementA=new Fl,this.jacobianElementB=new Fl,this.enabled=!0,this.multiplier=0,this.setSpookParams(1e7,4,1/60)}setSpookParams(t,e,n){let i=e,r=t,o=n;this.a=4/(o*(1+4*i)),this.b=4*i/(1+4*i),this.eps=4/(o*o*r*(1+4*i))}computeB(t,e,n){let i=this.computeGW(),r=this.computeGq(),o=this.computeGiMf();return-r*t-i*e-o*n}computeGq(){let t=this.jacobianElementA,e=this.jacobianElementB,n=this.bi,i=this.bj,r=n.position,o=i.position;return t.spatial.dot(r)+e.spatial.dot(o)}computeGW(){let t=this.jacobianElementA,e=this.jacobianElementB,n=this.bi,i=this.bj,r=n.velocity,o=i.velocity,a=n.angularVelocity,c=i.angularVelocity;return t.multiplyVectors(r,a)+e.multiplyVectors(o,c)}computeGWlambda(){let t=this.jacobianElementA,e=this.jacobianElementB,n=this.bi,i=this.bj,r=n.vlambda,o=i.vlambda,a=n.wlambda,c=i.wlambda;return t.multiplyVectors(r,a)+e.multiplyVectors(o,c)}computeGiMf(){let t=this.jacobianElementA,e=this.jacobianElementB,n=this.bi,i=this.bj,r=n.force,o=n.torque,a=i.force,c=i.torque,l=n.invMassSolve,h=i.invMassSolve;return r.scale(l,Yd),a.scale(h,$d),n.invInertiaWorldSolve.vmult(o,Jd),i.invInertiaWorldSolve.vmult(c,Zd),t.multiplyVectors(Yd,Jd)+e.multiplyVectors($d,Zd)}computeGiMGt(){let t=this.jacobianElementA,e=this.jacobianElementB,n=this.bi,i=this.bj,r=n.invMassSolve,o=i.invMassSolve,a=n.invInertiaWorldSolve,c=i.invInertiaWorldSolve,l=r+o;return a.vmult(t.rotational,wl),l+=wl.dot(t.rotational),c.vmult(e.rotational,wl),l+=wl.dot(e.rotational),l}addToWlambda(t){let e=this.jacobianElementA,n=this.jacobianElementB,i=this.bi,r=this.bj,o=a_;i.vlambda.addScaledVector(i.invMassSolve*t,e.spatial,i.vlambda),r.vlambda.addScaledVector(r.invMassSolve*t,n.spatial,r.vlambda),i.invInertiaWorldSolve.vmult(e.rotational,o),i.wlambda.addScaledVector(t,o,i.wlambda),r.invInertiaWorldSolve.vmult(n.rotational,o),r.wlambda.addScaledVector(t,o,r.wlambda)}computeC(){return this.computeGiMGt()+this.eps}};_o.idCounter=0;var Yd=new R,$d=new R,Jd=new R,Zd=new R,wl=new R,a_=new R,wh=class extends _o{constructor(t,e,n){n===void 0&&(n=1e6),super(t,e,0,n),this.restitution=0,this.ri=new R,this.rj=new R,this.ni=new R}computeB(t){let e=this.a,n=this.b,i=this.bi,r=this.bj,o=this.ri,a=this.rj,c=l_,l=c_,h=i.velocity,d=i.angularVelocity;i.force,i.torque;let u=r.velocity,f=r.angularVelocity;r.force,r.torque;let g=h_,_=this.jacobianElementA,p=this.jacobianElementB,m=this.ni;o.cross(m,c),a.cross(m,l),m.negate(_.spatial),c.negate(_.rotational),p.spatial.copy(m),p.rotational.copy(l),g.copy(r.position),g.vadd(a,g),g.vsub(i.position,g),g.vsub(o,g);let x=m.dot(g),w=this.restitution+1,v=w*u.dot(m)-w*h.dot(m)+f.dot(l)-d.dot(c),b=this.computeGiMf();return-x*e-v*n-t*b}getImpactVelocityAlongNormal(){let t=u_,e=d_,n=f_,i=p_,r=m_;return this.bi.position.vadd(this.ri,n),this.bj.position.vadd(this.rj,i),this.bi.getVelocityAtWorldPoint(n,t),this.bj.getVelocityAtWorldPoint(i,e),t.vsub(e,r),this.ni.dot(r)}},l_=new R,c_=new R,h_=new R,u_=new R,d_=new R,f_=new R,p_=new R,m_=new R;var Z1=new R,j1=new R;var K1=new R,Q1=new R;new R;new R;var tw=new R,ew=new R;var nw=new R,iw=new R,Ll=class extends _o{constructor(t,e,n){super(t,e,-n,n),this.ri=new R,this.rj=new R,this.t=new R}computeB(t){this.a;let e=this.b;this.bi,this.bj;let n=this.ri,i=this.rj,r=g_,o=x_,a=this.t;n.cross(a,r),i.cross(a,o);let c=this.jacobianElementA,l=this.jacobianElementB;a.negate(c.spatial),r.negate(c.rotational),l.spatial.copy(a),l.rotational.copy(o);let h=this.computeGW(),d=this.computeGiMf();return-h*e-t*d}},g_=new R,x_=new R,Xn=class s{constructor(t,e,n){n=Pl.defaults(n,{friction:.3,restitution:.3,contactEquationStiffness:1e7,contactEquationRelaxation:3,frictionEquationStiffness:1e7,frictionEquationRelaxation:3}),this.id=s.idCounter++,this.materials=[t,e],this.friction=n.friction,this.restitution=n.restitution,this.contactEquationStiffness=n.contactEquationStiffness,this.contactEquationRelaxation=n.contactEquationRelaxation,this.frictionEquationStiffness=n.frictionEquationStiffness,this.frictionEquationRelaxation=n.frictionEquationRelaxation}};Xn.idCounter=0;var qi=class s{constructor(t){t===void 0&&(t={});let e="";typeof t=="string"&&(e=t,t={}),this.name=e,this.id=s.idCounter++,this.friction=typeof t.friction<"u"?t.friction:-1,this.restitution=typeof t.restitution<"u"?t.restitution:-1}};qi.idCounter=0;var sw=new R,rw=new R,ow=new R,aw=new R,lw=new R,cw=new R,hw=new R,uw=new R,dw=new R,fw=new R,pw=new R;var mw=new R,gw=new R;new R;new R;new R;var xw=new R,yw=new R,_w=new R;new qn;new R;var vw=new R,Mw=new R,bw=[new R(1,0,0),new R(0,1,0),new R(0,0,1)],Sw=new R;var ww=new R,Ew=new R,Aw=new R;var Tw=new R,Cw=new R,Rw=new R,Iw=new R;var Pw=new R,Fw=new R,Lw=new R;var Dw=new R,Nw=new R;var Bw=new R,Uw=new R,Ow=new R,zw=new R,kw=new R,Vw=new R,Gw=new R;var vo=class extends Gt{constructor(){super({type:Gt.types.PLANE}),this.worldNormal=new R,this.worldNormalNeedsUpdate=!0,this.boundingSphereRadius=Number.MAX_VALUE}computeWorldNormal(t){let e=this.worldNormal;e.set(0,0,1),t.vmult(e,e),this.worldNormalNeedsUpdate=!1}calculateLocalInertia(t,e){return e===void 0&&(e=new R),e}volume(){return Number.MAX_VALUE}calculateWorldAABB(t,e,n,i){ki.set(0,0,1),e.vmult(ki,ki);let r=Number.MAX_VALUE;n.set(-r,-r,-r),i.set(r,r,r),ki.x===1?i.x=t.x:ki.x===-1&&(n.x=t.x),ki.y===1?i.y=t.y:ki.y===-1&&(n.y=t.y),ki.z===1?i.z=t.z:ki.z===-1&&(n.z=t.z)}updateBoundingSphereRadius(){this.boundingSphereRadius=Number.MAX_VALUE}},ki=new R;var Hw=new R,Ww=new R,qw=new R,Xw=new R,Yw=new R,$w=new R,Jw=new R,Zw=new R,jw=new R;var Kw=new R,Qw=new On;var tE=new R,eE=new On,nE=new R,iE=new R,sE=new R,rE=new R,oE=new R,aE=new R,lE=new R,cE=new On,hE=new R,uE=new Ee,dE=new On,Eh=class{constructor(){this.equations=[]}solve(t,e){return 0}addEquation(t){t.enabled&&!t.bi.isTrigger&&!t.bj.isTrigger&&this.equations.push(t)}removeEquation(t){let e=this.equations,n=e.indexOf(t);n!==-1&&e.splice(n,1)}removeAllEquations(){this.equations.length=0}},Ah=class extends Eh{constructor(){super(),this.iterations=10,this.tolerance=1e-7}solve(t,e){let n=0,i=this.iterations,r=this.tolerance*this.tolerance,o=this.equations,a=o.length,c=e.bodies,l=c.length,h=t,d,u,f,g,_,p;if(a!==0)for(let v=0;v!==l;v++)c[v].updateSolveMassProperties();let m=__,x=v_,w=y_;m.length=a,x.length=a,w.length=a;for(let v=0;v!==a;v++){let b=o[v];w[v]=0,x[v]=b.computeB(h),m[v]=1/b.computeC()}if(a!==0){for(let M=0;M!==l;M++){let y=c[M],A=y.vlambda,k=y.wlambda;A.set(0,0,0),k.set(0,0,0)}for(n=0;n!==i;n++){g=0;for(let M=0;M!==a;M++){let y=o[M];d=x[M],u=m[M],p=w[M],_=y.computeGWlambda(),f=u*(d-_-y.eps*p),p+f<y.minForce?f=y.minForce-p:p+f>y.maxForce&&(f=y.maxForce-p),w[M]+=f,g+=f>0?f:-f,y.addToWlambda(f)}if(g*g<r)break}for(let M=0;M!==l;M++){let y=c[M],A=y.velocity,k=y.angularVelocity;y.vlambda.vmul(y.linearFactor,y.vlambda),A.vadd(y.vlambda,A),y.wlambda.vmul(y.angularFactor,y.wlambda),k.vadd(y.wlambda,k)}let v=o.length,b=1/h;for(;v--;)o[v].multiplier=w[v]*b}return n}},y_=[],__=[],v_=[];var fE=ce.STATIC;var Th=class{constructor(){this.objects=[],this.type=Object}release(){let t=arguments.length;for(let e=0;e!==t;e++)this.objects.push(e<0||arguments.length<=e?void 0:arguments[e]);return this}get(){return this.objects.length===0?this.constructObject():this.objects.pop()}constructObject(){throw new Error("constructObject() not implemented in this Pool subclass yet!")}resize(t){let e=this.objects;for(;e.length>t;)e.pop();for(;e.length<t;)e.push(this.constructObject());return this}},Ch=class extends Th{constructor(){super(...arguments),this.type=R}constructObject(){return new R}},Be={sphereSphere:Gt.types.SPHERE,spherePlane:Gt.types.SPHERE|Gt.types.PLANE,boxBox:Gt.types.BOX|Gt.types.BOX,sphereBox:Gt.types.SPHERE|Gt.types.BOX,planeBox:Gt.types.PLANE|Gt.types.BOX,convexConvex:Gt.types.CONVEXPOLYHEDRON,sphereConvex:Gt.types.SPHERE|Gt.types.CONVEXPOLYHEDRON,planeConvex:Gt.types.PLANE|Gt.types.CONVEXPOLYHEDRON,boxConvex:Gt.types.BOX|Gt.types.CONVEXPOLYHEDRON,sphereHeightfield:Gt.types.SPHERE|Gt.types.HEIGHTFIELD,boxHeightfield:Gt.types.BOX|Gt.types.HEIGHTFIELD,convexHeightfield:Gt.types.CONVEXPOLYHEDRON|Gt.types.HEIGHTFIELD,sphereParticle:Gt.types.PARTICLE|Gt.types.SPHERE,planeParticle:Gt.types.PLANE|Gt.types.PARTICLE,boxParticle:Gt.types.BOX|Gt.types.PARTICLE,convexParticle:Gt.types.PARTICLE|Gt.types.CONVEXPOLYHEDRON,cylinderCylinder:Gt.types.CYLINDER,sphereCylinder:Gt.types.SPHERE|Gt.types.CYLINDER,planeCylinder:Gt.types.PLANE|Gt.types.CYLINDER,boxCylinder:Gt.types.BOX|Gt.types.CYLINDER,convexCylinder:Gt.types.CONVEXPOLYHEDRON|Gt.types.CYLINDER,heightfieldCylinder:Gt.types.HEIGHTFIELD|Gt.types.CYLINDER,particleCylinder:Gt.types.PARTICLE|Gt.types.CYLINDER,sphereTrimesh:Gt.types.SPHERE|Gt.types.TRIMESH,planeTrimesh:Gt.types.PLANE|Gt.types.TRIMESH},Rh=class{get[Be.sphereSphere](){return this.sphereSphere}get[Be.spherePlane](){return this.spherePlane}get[Be.boxBox](){return this.boxBox}get[Be.sphereBox](){return this.sphereBox}get[Be.planeBox](){return this.planeBox}get[Be.convexConvex](){return this.convexConvex}get[Be.sphereConvex](){return this.sphereConvex}get[Be.planeConvex](){return this.planeConvex}get[Be.boxConvex](){return this.boxConvex}get[Be.sphereHeightfield](){return this.sphereHeightfield}get[Be.boxHeightfield](){return this.boxHeightfield}get[Be.convexHeightfield](){return this.convexHeightfield}get[Be.sphereParticle](){return this.sphereParticle}get[Be.planeParticle](){return this.planeParticle}get[Be.boxParticle](){return this.boxParticle}get[Be.convexParticle](){return this.convexParticle}get[Be.cylinderCylinder](){return this.convexConvex}get[Be.sphereCylinder](){return this.sphereConvex}get[Be.planeCylinder](){return this.planeConvex}get[Be.boxCylinder](){return this.boxConvex}get[Be.convexCylinder](){return this.convexConvex}get[Be.heightfieldCylinder](){return this.heightfieldCylinder}get[Be.particleCylinder](){return this.particleCylinder}get[Be.sphereTrimesh](){return this.sphereTrimesh}get[Be.planeTrimesh](){return this.planeTrimesh}constructor(t){this.contactPointPool=[],this.frictionEquationPool=[],this.result=[],this.frictionResult=[],this.v3pool=new Ch,this.world=t,this.currentContactMaterial=t.defaultContactMaterial,this.enableFrictionReduction=!1}createContactEquation(t,e,n,i,r,o){let a;this.contactPointPool.length?(a=this.contactPointPool.pop(),a.bi=t,a.bj=e):a=new wh(t,e),a.enabled=t.collisionResponse&&e.collisionResponse&&n.collisionResponse&&i.collisionResponse;let c=this.currentContactMaterial;a.restitution=c.restitution,a.setSpookParams(c.contactEquationStiffness,c.contactEquationRelaxation,this.world.dt);let l=n.material||t.material,h=i.material||e.material;return l&&h&&l.restitution>=0&&h.restitution>=0&&(a.restitution=l.restitution*h.restitution),a.si=r||n,a.sj=o||i,a}createFrictionEquationsFromContact(t,e){let n=t.bi,i=t.bj,r=t.si,o=t.sj,a=this.world,c=this.currentContactMaterial,l=c.friction,h=r.material||n.material,d=o.material||i.material;if(h&&d&&h.friction>=0&&d.friction>=0&&(l=h.friction*d.friction),l>0){let u=l*(a.frictionGravity||a.gravity).length(),f=n.invMass+i.invMass;f>0&&(f=1/f);let g=this.frictionEquationPool,_=g.length?g.pop():new Ll(n,i,u*f),p=g.length?g.pop():new Ll(n,i,u*f);return _.bi=p.bi=n,_.bj=p.bj=i,_.minForce=p.minForce=-u*f,_.maxForce=p.maxForce=u*f,_.ri.copy(t.ri),_.rj.copy(t.rj),p.ri.copy(t.ri),p.rj.copy(t.rj),t.ni.tangents(_.t,p.t),_.setSpookParams(c.frictionEquationStiffness,c.frictionEquationRelaxation,a.dt),p.setSpookParams(c.frictionEquationStiffness,c.frictionEquationRelaxation,a.dt),_.enabled=p.enabled=t.enabled,e.push(_,p),!0}return!1}createFrictionFromAverage(t){let e=this.result[this.result.length-1];if(!this.createFrictionEquationsFromContact(e,this.frictionResult)||t===1)return;let n=this.frictionResult[this.frictionResult.length-2],i=this.frictionResult[this.frictionResult.length-1];Cs.setZero(),pr.setZero(),mr.setZero();let r=e.bi;e.bj;for(let a=0;a!==t;a++)e=this.result[this.result.length-1-a],e.bi!==r?(Cs.vadd(e.ni,Cs),pr.vadd(e.ri,pr),mr.vadd(e.rj,mr)):(Cs.vsub(e.ni,Cs),pr.vadd(e.rj,pr),mr.vadd(e.ri,mr));let o=1/t;pr.scale(o,n.ri),mr.scale(o,n.rj),i.ri.copy(n.ri),i.rj.copy(n.rj),Cs.normalize(),Cs.tangents(n.t,i.t)}getContacts(t,e,n,i,r,o,a){this.contactPointPool=r,this.frictionEquationPool=a,this.result=i,this.frictionResult=o;let c=S_,l=w_,h=M_,d=b_;for(let u=0,f=t.length;u!==f;u++){let g=t[u],_=e[u],p=null;g.material&&_.material&&(p=n.getContactMaterial(g.material,_.material)||null);let m=g.type&ce.KINEMATIC&&_.type&ce.STATIC||g.type&ce.STATIC&&_.type&ce.KINEMATIC||g.type&ce.KINEMATIC&&_.type&ce.KINEMATIC;for(let x=0;x<g.shapes.length;x++){g.quaternion.mult(g.shapeOrientations[x],c),g.quaternion.vmult(g.shapeOffsets[x],h),h.vadd(g.position,h);let w=g.shapes[x];for(let v=0;v<_.shapes.length;v++){_.quaternion.mult(_.shapeOrientations[v],l),_.quaternion.vmult(_.shapeOffsets[v],d),d.vadd(_.position,d);let b=_.shapes[v];if(!(w.collisionFilterMask&b.collisionFilterGroup&&b.collisionFilterMask&w.collisionFilterGroup)||h.distanceTo(d)>w.boundingSphereRadius+b.boundingSphereRadius)continue;let M=null;w.material&&b.material&&(M=n.getContactMaterial(w.material,b.material)||null),this.currentContactMaterial=M||p||n.defaultContactMaterial;let y=w.type|b.type,A=this[y];if(A){let k=!1;w.type<b.type?k=A.call(this,w,b,h,d,c,l,g,_,w,b,m):k=A.call(this,b,w,d,h,l,c,_,g,w,b,m),k&&m&&(n.shapeOverlapKeeper.set(w.id,b.id),n.bodyOverlapKeeper.set(g.id,_.id))}}}}}sphereSphere(t,e,n,i,r,o,a,c,l,h,d){if(d)return n.distanceSquared(i)<(t.radius+e.radius)**2;let u=this.createContactEquation(a,c,t,e,l,h);i.vsub(n,u.ni),u.ni.normalize(),u.ri.copy(u.ni),u.rj.copy(u.ni),u.ri.scale(t.radius,u.ri),u.rj.scale(-e.radius,u.rj),u.ri.vadd(n,u.ri),u.ri.vsub(a.position,u.ri),u.rj.vadd(i,u.rj),u.rj.vsub(c.position,u.rj),this.result.push(u),this.createFrictionEquationsFromContact(u,this.frictionResult)}spherePlane(t,e,n,i,r,o,a,c,l,h,d){let u=this.createContactEquation(a,c,t,e,l,h);if(u.ni.set(0,0,1),o.vmult(u.ni,u.ni),u.ni.negate(u.ni),u.ni.normalize(),u.ni.scale(t.radius,u.ri),n.vsub(i,El),u.ni.scale(u.ni.dot(El),jd),El.vsub(jd,u.rj),-El.dot(u.ni)<=t.radius){if(d)return!0;let f=u.ri,g=u.rj;f.vadd(n,f),f.vsub(a.position,f),g.vadd(i,g),g.vsub(c.position,g),this.result.push(u),this.createFrictionEquationsFromContact(u,this.frictionResult)}}boxBox(t,e,n,i,r,o,a,c,l,h,d){return t.convexPolyhedronRepresentation.material=t.material,e.convexPolyhedronRepresentation.material=e.material,t.convexPolyhedronRepresentation.collisionResponse=t.collisionResponse,e.convexPolyhedronRepresentation.collisionResponse=e.collisionResponse,this.convexConvex(t.convexPolyhedronRepresentation,e.convexPolyhedronRepresentation,n,i,r,o,a,c,t,e,d)}sphereBox(t,e,n,i,r,o,a,c,l,h,d){let u=this.v3pool,f=Z_;n.vsub(i,Al),e.getSideNormals(f,o);let g=t.radius,_=!1,p=K_,m=Q_,x=tv,w=null,v=0,b=0,M=0,y=null;for(let O=0,G=f.length;O!==G&&_===!1;O++){let Y=Y_;Y.copy(f[O]);let W=Y.length();Y.normalize();let Z=Al.dot(Y);if(Z<W+g&&Z>0){let et=$_,K=J_;et.copy(f[(O+1)%3]),K.copy(f[(O+2)%3]);let xt=et.length(),tt=K.length();et.normalize(),K.normalize();let dt=Al.dot(et),Rt=Al.dot(K);if(dt<xt&&dt>-xt&&Rt<tt&&Rt>-tt){let Nt=Math.abs(Z-W-g);if((y===null||Nt<y)&&(y=Nt,b=dt,M=Rt,w=W,p.copy(Y),m.copy(et),x.copy(K),v++,d))return!0}}}if(v){_=!0;let O=this.createContactEquation(a,c,t,e,l,h);p.scale(-g,O.ri),O.ni.copy(p),O.ni.negate(O.ni),p.scale(w,p),m.scale(b,m),p.vadd(m,p),x.scale(M,x),p.vadd(x,O.rj),O.ri.vadd(n,O.ri),O.ri.vsub(a.position,O.ri),O.rj.vadd(i,O.rj),O.rj.vsub(c.position,O.rj),this.result.push(O),this.createFrictionEquationsFromContact(O,this.frictionResult)}let A=u.get(),k=j_;for(let O=0;O!==2&&!_;O++)for(let G=0;G!==2&&!_;G++)for(let Y=0;Y!==2&&!_;Y++)if(A.set(0,0,0),O?A.vadd(f[0],A):A.vsub(f[0],A),G?A.vadd(f[1],A):A.vsub(f[1],A),Y?A.vadd(f[2],A):A.vsub(f[2],A),i.vadd(A,k),k.vsub(n,k),k.lengthSquared()<g*g){if(d)return!0;_=!0;let W=this.createContactEquation(a,c,t,e,l,h);W.ri.copy(k),W.ri.normalize(),W.ni.copy(W.ri),W.ri.scale(g,W.ri),W.rj.copy(A),W.ri.vadd(n,W.ri),W.ri.vsub(a.position,W.ri),W.rj.vadd(i,W.rj),W.rj.vsub(c.position,W.rj),this.result.push(W),this.createFrictionEquationsFromContact(W,this.frictionResult)}u.release(A),A=null;let N=u.get(),F=u.get(),U=u.get(),L=u.get(),C=u.get(),B=f.length;for(let O=0;O!==B&&!_;O++)for(let G=0;G!==B&&!_;G++)if(O%3!==G%3){f[G].cross(f[O],N),N.normalize(),f[O].vadd(f[G],F),U.copy(n),U.vsub(F,U),U.vsub(i,U);let Y=U.dot(N);N.scale(Y,L);let W=0;for(;W===O%3||W===G%3;)W++;C.copy(n),C.vsub(L,C),C.vsub(F,C),C.vsub(i,C);let Z=Math.abs(Y),et=C.length();if(Z<f[W].length()&&et<g){if(d)return!0;_=!0;let K=this.createContactEquation(a,c,t,e,l,h);F.vadd(L,K.rj),K.rj.copy(K.rj),C.negate(K.ni),K.ni.normalize(),K.ri.copy(K.rj),K.ri.vadd(i,K.ri),K.ri.vsub(n,K.ri),K.ri.normalize(),K.ri.scale(g,K.ri),K.ri.vadd(n,K.ri),K.ri.vsub(a.position,K.ri),K.rj.vadd(i,K.rj),K.rj.vsub(c.position,K.rj),this.result.push(K),this.createFrictionEquationsFromContact(K,this.frictionResult)}}u.release(N,F,U,L,C)}planeBox(t,e,n,i,r,o,a,c,l,h,d){return e.convexPolyhedronRepresentation.material=e.material,e.convexPolyhedronRepresentation.collisionResponse=e.collisionResponse,e.convexPolyhedronRepresentation.id=e.id,this.planeConvex(t,e.convexPolyhedronRepresentation,n,i,r,o,a,c,t,e,d)}convexConvex(t,e,n,i,r,o,a,c,l,h,d,u,f){let g=mv;if(!(n.distanceTo(i)>t.boundingSphereRadius+e.boundingSphereRadius)&&t.findSeparatingAxis(e,n,r,i,o,g,u,f)){let _=[],p=gv;t.clipAgainstHull(n,r,e,i,o,g,-100,100,_);let m=0;for(let x=0;x!==_.length;x++){if(d)return!0;let w=this.createContactEquation(a,c,t,e,l,h),v=w.ri,b=w.rj;g.negate(w.ni),_[x].normal.negate(p),p.scale(_[x].depth,p),_[x].point.vadd(p,v),b.copy(_[x].point),v.vsub(n,v),b.vsub(i,b),v.vadd(n,v),v.vsub(a.position,v),b.vadd(i,b),b.vsub(c.position,b),this.result.push(w),m++,this.enableFrictionReduction||this.createFrictionEquationsFromContact(w,this.frictionResult)}this.enableFrictionReduction&&m&&this.createFrictionFromAverage(m)}}sphereConvex(t,e,n,i,r,o,a,c,l,h,d){let u=this.v3pool;n.vsub(i,ev);let f=e.faceNormals,g=e.faces,_=e.vertices,p=t.radius,m=!1;for(let x=0;x!==_.length;x++){let w=_[x],v=rv;o.vmult(w,v),i.vadd(v,v);let b=sv;if(v.vsub(n,b),b.lengthSquared()<p*p){if(d)return!0;m=!0;let M=this.createContactEquation(a,c,t,e,l,h);M.ri.copy(b),M.ri.normalize(),M.ni.copy(M.ri),M.ri.scale(p,M.ri),v.vsub(i,M.rj),M.ri.vadd(n,M.ri),M.ri.vsub(a.position,M.ri),M.rj.vadd(i,M.rj),M.rj.vsub(c.position,M.rj),this.result.push(M),this.createFrictionEquationsFromContact(M,this.frictionResult);return}}for(let x=0,w=g.length;x!==w&&m===!1;x++){let v=f[x],b=g[x],M=ov;o.vmult(v,M);let y=av;o.vmult(_[b[0]],y),y.vadd(i,y);let A=lv;M.scale(-p,A),n.vadd(A,A);let k=cv;A.vsub(y,k);let N=k.dot(M),F=hv;if(n.vsub(y,F),N<0&&F.dot(M)>0){let U=[];for(let L=0,C=b.length;L!==C;L++){let B=u.get();o.vmult(_[b[L]],B),i.vadd(B,B),U.push(B)}if(X_(U,M,n)){if(d)return!0;m=!0;let L=this.createContactEquation(a,c,t,e,l,h);M.scale(-p,L.ri),M.negate(L.ni);let C=u.get();M.scale(-N,C);let B=u.get();M.scale(-p,B),n.vsub(i,L.rj),L.rj.vadd(B,L.rj),L.rj.vadd(C,L.rj),L.rj.vadd(i,L.rj),L.rj.vsub(c.position,L.rj),L.ri.vadd(n,L.ri),L.ri.vsub(a.position,L.ri),u.release(C),u.release(B),this.result.push(L),this.createFrictionEquationsFromContact(L,this.frictionResult);for(let O=0,G=U.length;O!==G;O++)u.release(U[O]);return}else for(let L=0;L!==b.length;L++){let C=u.get(),B=u.get();o.vmult(_[b[(L+1)%b.length]],C),o.vmult(_[b[(L+2)%b.length]],B),i.vadd(C,C),i.vadd(B,B);let O=nv;B.vsub(C,O);let G=iv;O.unit(G);let Y=u.get(),W=u.get();n.vsub(C,W);let Z=W.dot(G);G.scale(Z,Y),Y.vadd(C,Y);let et=u.get();if(Y.vsub(n,et),Z>0&&Z*Z<O.lengthSquared()&&et.lengthSquared()<p*p){if(d)return!0;let K=this.createContactEquation(a,c,t,e,l,h);Y.vsub(i,K.rj),Y.vsub(n,K.ni),K.ni.normalize(),K.ni.scale(p,K.ri),K.rj.vadd(i,K.rj),K.rj.vsub(c.position,K.rj),K.ri.vadd(n,K.ri),K.ri.vsub(a.position,K.ri),this.result.push(K),this.createFrictionEquationsFromContact(K,this.frictionResult);for(let xt=0,tt=U.length;xt!==tt;xt++)u.release(U[xt]);u.release(C),u.release(B),u.release(Y),u.release(et),u.release(W);return}u.release(C),u.release(B),u.release(Y),u.release(et),u.release(W)}for(let L=0,C=U.length;L!==C;L++)u.release(U[L])}}}planeConvex(t,e,n,i,r,o,a,c,l,h,d){let u=uv,f=dv;f.set(0,0,1),r.vmult(f,f);let g=0,_=fv;for(let p=0;p!==e.vertices.length;p++)if(u.copy(e.vertices[p]),o.vmult(u,u),i.vadd(u,u),u.vsub(n,_),f.dot(_)<=0){if(d)return!0;let x=this.createContactEquation(a,c,t,e,l,h),w=pv;f.scale(f.dot(_),w),u.vsub(w,w),w.vsub(n,x.ri),x.ni.copy(f),u.vsub(i,x.rj),x.ri.vadd(n,x.ri),x.ri.vsub(a.position,x.ri),x.rj.vadd(i,x.rj),x.rj.vsub(c.position,x.rj),this.result.push(x),g++,this.enableFrictionReduction||this.createFrictionEquationsFromContact(x,this.frictionResult)}this.enableFrictionReduction&&g&&this.createFrictionFromAverage(g)}boxConvex(t,e,n,i,r,o,a,c,l,h,d){return t.convexPolyhedronRepresentation.material=t.material,t.convexPolyhedronRepresentation.collisionResponse=t.collisionResponse,this.convexConvex(t.convexPolyhedronRepresentation,e,n,i,r,o,a,c,t,e,d)}sphereHeightfield(t,e,n,i,r,o,a,c,l,h,d){let u=e.data,f=t.radius,g=e.elementSize,_=Cv,p=Tv;Ee.pointToLocalFrame(i,o,n,p);let m=Math.floor((p.x-f)/g)-1,x=Math.ceil((p.x+f)/g)+1,w=Math.floor((p.y-f)/g)-1,v=Math.ceil((p.y+f)/g)+1;if(x<0||v<0||m>u.length||w>u[0].length)return;m<0&&(m=0),x<0&&(x=0),w<0&&(w=0),v<0&&(v=0),m>=u.length&&(m=u.length-1),x>=u.length&&(x=u.length-1),v>=u[0].length&&(v=u[0].length-1),w>=u[0].length&&(w=u[0].length-1);let b=[];e.getRectMinMax(m,w,x,v,b);let M=b[0],y=b[1];if(p.z-f>y||p.z+f<M)return;let A=this.result;for(let k=m;k<x;k++)for(let N=w;N<v;N++){let F=A.length,U=!1;if(e.getConvexTrianglePillar(k,N,!1),Ee.pointToWorldFrame(i,o,e.pillarOffset,_),n.distanceTo(_)<e.pillarConvex.boundingSphereRadius+t.boundingSphereRadius&&(U=this.sphereConvex(t,e.pillarConvex,n,_,r,o,a,c,t,e,d)),d&&U||(e.getConvexTrianglePillar(k,N,!0),Ee.pointToWorldFrame(i,o,e.pillarOffset,_),n.distanceTo(_)<e.pillarConvex.boundingSphereRadius+t.boundingSphereRadius&&(U=this.sphereConvex(t,e.pillarConvex,n,_,r,o,a,c,t,e,d)),d&&U))return!0;if(A.length-F>2)return}}boxHeightfield(t,e,n,i,r,o,a,c,l,h,d){return t.convexPolyhedronRepresentation.material=t.material,t.convexPolyhedronRepresentation.collisionResponse=t.collisionResponse,this.convexHeightfield(t.convexPolyhedronRepresentation,e,n,i,r,o,a,c,t,e,d)}convexHeightfield(t,e,n,i,r,o,a,c,l,h,d){let u=e.data,f=e.elementSize,g=t.boundingSphereRadius,_=Ev,p=Av,m=wv;Ee.pointToLocalFrame(i,o,n,m);let x=Math.floor((m.x-g)/f)-1,w=Math.ceil((m.x+g)/f)+1,v=Math.floor((m.y-g)/f)-1,b=Math.ceil((m.y+g)/f)+1;if(w<0||b<0||x>u.length||v>u[0].length)return;x<0&&(x=0),w<0&&(w=0),v<0&&(v=0),b<0&&(b=0),x>=u.length&&(x=u.length-1),w>=u.length&&(w=u.length-1),b>=u[0].length&&(b=u[0].length-1),v>=u[0].length&&(v=u[0].length-1);let M=[];e.getRectMinMax(x,v,w,b,M);let y=M[0],A=M[1];if(!(m.z-g>A||m.z+g<y))for(let k=x;k<w;k++)for(let N=v;N<b;N++){let F=!1;if(e.getConvexTrianglePillar(k,N,!1),Ee.pointToWorldFrame(i,o,e.pillarOffset,_),n.distanceTo(_)<e.pillarConvex.boundingSphereRadius+t.boundingSphereRadius&&(F=this.convexConvex(t,e.pillarConvex,n,_,r,o,a,c,null,null,d,p,null)),d&&F||(e.getConvexTrianglePillar(k,N,!0),Ee.pointToWorldFrame(i,o,e.pillarOffset,_),n.distanceTo(_)<e.pillarConvex.boundingSphereRadius+t.boundingSphereRadius&&(F=this.convexConvex(t,e.pillarConvex,n,_,r,o,a,c,null,null,d,p,null)),d&&F))return!0}}sphereParticle(t,e,n,i,r,o,a,c,l,h,d){let u=vv;if(u.set(0,0,1),i.vsub(n,u),u.lengthSquared()<=t.radius*t.radius){if(d)return!0;let g=this.createContactEquation(c,a,e,t,l,h);u.normalize(),g.rj.copy(u),g.rj.scale(t.radius,g.rj),g.ni.copy(u),g.ni.negate(g.ni),g.ri.set(0,0,0),this.result.push(g),this.createFrictionEquationsFromContact(g,this.frictionResult)}}planeParticle(t,e,n,i,r,o,a,c,l,h,d){let u=xv;u.set(0,0,1),a.quaternion.vmult(u,u);let f=yv;if(i.vsub(a.position,f),u.dot(f)<=0){if(d)return!0;let _=this.createContactEquation(c,a,e,t,l,h);_.ni.copy(u),_.ni.negate(_.ni),_.ri.set(0,0,0);let p=_v;u.scale(u.dot(i),p),i.vsub(p,p),_.rj.copy(p),this.result.push(_),this.createFrictionEquationsFromContact(_,this.frictionResult)}}boxParticle(t,e,n,i,r,o,a,c,l,h,d){return t.convexPolyhedronRepresentation.material=t.material,t.convexPolyhedronRepresentation.collisionResponse=t.collisionResponse,this.convexParticle(t.convexPolyhedronRepresentation,e,n,i,r,o,a,c,t,e,d)}convexParticle(t,e,n,i,r,o,a,c,l,h,d){let u=-1,f=bv,g=Sv,_=null,p=Mv;if(p.copy(i),p.vsub(n,p),r.conjugate(Kd),Kd.vmult(p,p),t.pointIsInside(p)){t.worldVerticesNeedsUpdate&&t.computeWorldVertices(n,r),t.worldFaceNormalsNeedsUpdate&&t.computeWorldFaceNormals(r);for(let m=0,x=t.faces.length;m!==x;m++){let w=[t.worldVertices[t.faces[m][0]]],v=t.worldFaceNormals[m];i.vsub(w[0],Qd);let b=-v.dot(Qd);if(_===null||Math.abs(b)<Math.abs(_)){if(d)return!0;_=b,u=m,f.copy(v)}}if(u!==-1){let m=this.createContactEquation(c,a,e,t,l,h);f.scale(_,g),g.vadd(i,g),g.vsub(n,g),m.rj.copy(g),f.negate(m.ni),m.ri.set(0,0,0);let x=m.ri,w=m.rj;x.vadd(i,x),x.vsub(c.position,x),w.vadd(n,w),w.vsub(a.position,w),this.result.push(m),this.createFrictionEquationsFromContact(m,this.frictionResult)}else console.warn("Point found inside convex, but did not find penetrating face!")}}heightfieldCylinder(t,e,n,i,r,o,a,c,l,h,d){return this.convexHeightfield(e,t,i,n,o,r,c,a,l,h,d)}particleCylinder(t,e,n,i,r,o,a,c,l,h,d){return this.convexParticle(e,t,i,n,o,r,c,a,l,h,d)}sphereTrimesh(t,e,n,i,r,o,a,c,l,h,d){let u=F_,f=L_,g=D_,_=N_,p=B_,m=U_,x=V_,w=P_,v=R_,b=G_;Ee.pointToLocalFrame(i,o,n,p);let M=t.radius;x.lowerBound.set(p.x-M,p.y-M,p.z-M),x.upperBound.set(p.x+M,p.y+M,p.z+M),e.getTrianglesInAABB(x,b);let y=I_,A=t.radius*t.radius;for(let L=0;L<b.length;L++)for(let C=0;C<3;C++)if(e.getVertex(e.indices[b[L]*3+C],y),y.vsub(p,v),v.lengthSquared()<=A){if(w.copy(y),Ee.pointToWorldFrame(i,o,w,y),y.vsub(n,v),d)return!0;let B=this.createContactEquation(a,c,t,e,l,h);B.ni.copy(v),B.ni.normalize(),B.ri.copy(B.ni),B.ri.scale(t.radius,B.ri),B.ri.vadd(n,B.ri),B.ri.vsub(a.position,B.ri),B.rj.copy(y),B.rj.vsub(c.position,B.rj),this.result.push(B),this.createFrictionEquationsFromContact(B,this.frictionResult)}for(let L=0;L<b.length;L++)for(let C=0;C<3;C++){e.getVertex(e.indices[b[L]*3+C],u),e.getVertex(e.indices[b[L]*3+(C+1)%3],f),f.vsub(u,g),p.vsub(f,m);let B=m.dot(g);p.vsub(u,m);let O=m.dot(g);if(O>0&&B<0&&(p.vsub(u,m),_.copy(g),_.normalize(),O=m.dot(_),_.scale(O,m),m.vadd(u,m),m.distanceTo(p)<t.radius)){if(d)return!0;let Y=this.createContactEquation(a,c,t,e,l,h);m.vsub(p,Y.ni),Y.ni.normalize(),Y.ni.scale(t.radius,Y.ri),Y.ri.vadd(n,Y.ri),Y.ri.vsub(a.position,Y.ri),Ee.pointToWorldFrame(i,o,m,m),m.vsub(c.position,Y.rj),Ee.vectorToWorldFrame(o,Y.ni,Y.ni),Ee.vectorToWorldFrame(o,Y.ri,Y.ri),this.result.push(Y),this.createFrictionEquationsFromContact(Y,this.frictionResult)}}let k=O_,N=z_,F=k_,U=C_;for(let L=0,C=b.length;L!==C;L++){e.getTriangleVertices(b[L],k,N,F),e.getNormal(b[L],U),p.vsub(k,m);let B=m.dot(U);if(U.scale(B,m),p.vsub(m,m),B=m.distanceTo(p),qn.pointInTriangle(m,k,N,F)&&B<t.radius){if(d)return!0;let O=this.createContactEquation(a,c,t,e,l,h);m.vsub(p,O.ni),O.ni.normalize(),O.ni.scale(t.radius,O.ri),O.ri.vadd(n,O.ri),O.ri.vsub(a.position,O.ri),Ee.pointToWorldFrame(i,o,m,m),m.vsub(c.position,O.rj),Ee.vectorToWorldFrame(o,O.ni,O.ni),Ee.vectorToWorldFrame(o,O.ri,O.ri),this.result.push(O),this.createFrictionEquationsFromContact(O,this.frictionResult)}}b.length=0}planeTrimesh(t,e,n,i,r,o,a,c,l,h,d){let u=new R,f=E_;f.set(0,0,1),r.vmult(f,f);for(let g=0;g<e.vertices.length/3;g++){e.getVertex(g,u);let _=new R;_.copy(u),Ee.pointToWorldFrame(i,o,_,u);let p=A_;if(u.vsub(n,p),f.dot(p)<=0){if(d)return!0;let x=this.createContactEquation(a,c,t,e,l,h);x.ni.copy(f);let w=T_;f.scale(p.dot(f),w),u.vsub(w,w),x.ri.copy(w),x.ri.vsub(a.position,x.ri),x.rj.copy(u),x.rj.vsub(c.position,x.rj),this.result.push(x),this.createFrictionEquationsFromContact(x,this.frictionResult)}}}},Cs=new R,pr=new R,mr=new R,M_=new R,b_=new R,S_=new hn,w_=new hn,E_=new R,A_=new R,T_=new R,C_=new R,R_=new R;new R;var I_=new R,P_=new R,F_=new R,L_=new R,D_=new R,N_=new R,B_=new R,U_=new R,O_=new R,z_=new R,k_=new R,V_=new On,G_=[],El=new R,jd=new R,H_=new R,W_=new R,q_=new R;function X_(s,t,e){let n=null,i=s.length;for(let r=0;r!==i;r++){let o=s[r],a=H_;s[(r+1)%i].vsub(o,a);let c=W_;a.cross(t,c);let l=q_;e.vsub(o,l);let h=c.dot(l);if(n===null||h>0&&n===!0||h<=0&&n===!1){n===null&&(n=h>0);continue}else return!1}return!0}var Al=new R,Y_=new R,$_=new R,J_=new R,Z_=[new R,new R,new R,new R,new R,new R],j_=new R,K_=new R,Q_=new R,tv=new R,ev=new R,nv=new R,iv=new R,sv=new R,rv=new R,ov=new R,av=new R,lv=new R,cv=new R,hv=new R;new R;new R;var uv=new R,dv=new R,fv=new R,pv=new R,mv=new R,gv=new R,xv=new R,yv=new R,_v=new R,vv=new R,Kd=new hn,Mv=new R;new R;var bv=new R,Qd=new R,Sv=new R,wv=new R,Ev=new R,Av=[0],Tv=new R,Cv=new R,Dl=class{constructor(){this.current=[],this.previous=[]}getKey(t,e){if(e<t){let n=e;e=t,t=n}return t<<16|e}set(t,e){let n=this.getKey(t,e),i=this.current,r=0;for(;n>i[r];)r++;if(n!==i[r]){for(let o=i.length-1;o>=r;o--)i[o+1]=i[o];i[r]=n}}tick(){let t=this.current;this.current=this.previous,this.previous=t,this.current.length=0}getDiff(t,e){let n=this.current,i=this.previous,r=n.length,o=i.length,a=0;for(let c=0;c<r;c++){let l=!1,h=n[c];for(;h>i[a];)a++;l=h===i[a],l||tf(t,h)}a=0;for(let c=0;c<o;c++){let l=!1,h=i[c];for(;h>n[a];)a++;l=n[a]===h,l||tf(e,h)}}};function tf(s,t){s.push((t&4294901760)>>16,t&65535)}var _h=(s,t)=>s<t?`${s}-${t}`:`${t}-${s}`,Ih=class{constructor(){this.data={keys:[]}}get(t,e){let n=_h(t,e);return this.data[n]}set(t,e,n){let i=_h(t,e);this.get(t,e)||this.data.keys.push(i),this.data[i]=n}delete(t,e){let n=_h(t,e),i=this.data.keys.indexOf(n);i!==-1&&this.data.keys.splice(i,1),delete this.data[n]}reset(){let t=this.data,e=t.keys;for(;e.length>0;){let n=e.pop();delete t[n]}}},Nl=class extends Cl{constructor(t){t===void 0&&(t={}),super(),this.dt=-1,this.allowSleep=!!t.allowSleep,this.contacts=[],this.frictionEquations=[],this.quatNormalizeSkip=t.quatNormalizeSkip!==void 0?t.quatNormalizeSkip:0,this.quatNormalizeFast=t.quatNormalizeFast!==void 0?t.quatNormalizeFast:!1,this.time=0,this.stepnumber=0,this.default_dt=1/60,this.nextId=0,this.gravity=new R,t.gravity&&this.gravity.copy(t.gravity),t.frictionGravity&&(this.frictionGravity=new R,this.frictionGravity.copy(t.frictionGravity)),this.broadphase=t.broadphase!==void 0?t.broadphase:new bh,this.bodies=[],this.hasActiveBodies=!1,this.solver=t.solver!==void 0?t.solver:new Ah,this.constraints=[],this.narrowphase=new Rh(this),this.collisionMatrix=new Tl,this.collisionMatrixPrevious=new Tl,this.bodyOverlapKeeper=new Dl,this.shapeOverlapKeeper=new Dl,this.contactmaterials=[],this.contactMaterialTable=new Ih,this.defaultMaterial=new qi("default"),this.defaultContactMaterial=new Xn(this.defaultMaterial,this.defaultMaterial,{friction:.3,restitution:0}),this.doProfiling=!1,this.profile={solve:0,makeContactConstraints:0,broadphase:0,integrate:0,narrowphase:0},this.accumulator=0,this.subsystems=[],this.addBodyEvent={type:"addBody",body:null},this.removeBodyEvent={type:"removeBody",body:null},this.idToBodyMap={},this.broadphase.setWorld(this)}getContactMaterial(t,e){return this.contactMaterialTable.get(t.id,e.id)}collisionMatrixTick(){let t=this.collisionMatrixPrevious;this.collisionMatrixPrevious=this.collisionMatrix,this.collisionMatrix=t,this.collisionMatrix.reset(),this.bodyOverlapKeeper.tick(),this.shapeOverlapKeeper.tick()}addConstraint(t){this.constraints.push(t)}removeConstraint(t){let e=this.constraints.indexOf(t);e!==-1&&this.constraints.splice(e,1)}rayTest(t,e,n){n instanceof xr?this.raycastClosest(t,e,{skipBackfaces:!0},n):this.raycastAll(t,e,{skipBackfaces:!0},n)}raycastAll(t,e,n,i){return n===void 0&&(n={}),n.mode=qn.ALL,n.from=t,n.to=e,n.callback=i,vh.intersectWorld(this,n)}raycastAny(t,e,n,i){return n===void 0&&(n={}),n.mode=qn.ANY,n.from=t,n.to=e,n.result=i,vh.intersectWorld(this,n)}raycastClosest(t,e,n,i){return n===void 0&&(n={}),n.mode=qn.CLOSEST,n.from=t,n.to=e,n.result=i,vh.intersectWorld(this,n)}addBody(t){this.bodies.includes(t)||(t.index=this.bodies.length,this.bodies.push(t),t.world=this,t.initPosition.copy(t.position),t.initVelocity.copy(t.velocity),t.timeLastSleepy=this.time,t instanceof ce&&(t.initAngularVelocity.copy(t.angularVelocity),t.initQuaternion.copy(t.quaternion)),this.collisionMatrix.setNumObjects(this.bodies.length),this.addBodyEvent.body=t,this.idToBodyMap[t.id]=t,this.dispatchEvent(this.addBodyEvent))}removeBody(t){t.world=null;let e=this.bodies.length-1,n=this.bodies,i=n.indexOf(t);if(i!==-1){n.splice(i,1);for(let r=0;r!==n.length;r++)n[r].index=r;this.collisionMatrix.setNumObjects(e),this.removeBodyEvent.body=t,delete this.idToBodyMap[t.id],this.dispatchEvent(this.removeBodyEvent)}}getBodyById(t){return this.idToBodyMap[t]}getShapeById(t){let e=this.bodies;for(let n=0;n<e.length;n++){let i=e[n].shapes;for(let r=0;r<i.length;r++){let o=i[r];if(o.id===t)return o}}return null}addContactMaterial(t){this.contactmaterials.push(t),this.contactMaterialTable.set(t.materials[0].id,t.materials[1].id,t)}removeContactMaterial(t){let e=this.contactmaterials.indexOf(t);e!==-1&&(this.contactmaterials.splice(e,1),this.contactMaterialTable.delete(t.materials[0].id,t.materials[1].id))}fixedStep(t,e){t===void 0&&(t=1/60),e===void 0&&(e=10);let n=nn.now()/1e3;if(!this.lastCallTime)this.step(t,void 0,e);else{let i=n-this.lastCallTime;this.step(t,i,e)}this.lastCallTime=n}step(t,e,n){if(n===void 0&&(n=10),e===void 0)this.internalStep(t),this.time+=t;else{this.accumulator+=e;let i=nn.now(),r=0;for(;this.accumulator>=t&&r<n&&(this.internalStep(t),this.accumulator-=t,r++,!(nn.now()-i>t*1e3)););this.accumulator=this.accumulator%t;let o=this.accumulator/t;for(let a=0;a!==this.bodies.length;a++){let c=this.bodies[a];c.previousPosition.lerp(c.position,o,c.interpolatedPosition),c.previousQuaternion.slerp(c.quaternion,o,c.interpolatedQuaternion),c.previousQuaternion.normalize()}this.time+=e}}internalStep(t){this.dt=t;let e=this.contacts,n=Lv,i=Dv,r=this.bodies.length,o=this.bodies,a=this.solver,c=this.gravity,l=this.doProfiling,h=this.profile,d=ce.DYNAMIC,u=-1/0,f=this.constraints,g=Fv;c.length();let _=c.x,p=c.y,m=c.z,x=0;for(l&&(u=nn.now()),x=0;x!==r;x++){let L=o[x];if(L.type===d){let C=L.force,B=L.mass;C.x+=B*_,C.y+=B*p,C.z+=B*m}}for(let L=0,C=this.subsystems.length;L!==C;L++)this.subsystems[L].update();l&&(u=nn.now()),n.length=0,i.length=0,this.broadphase.collisionPairs(this,n,i),l&&(h.broadphase=nn.now()-u);let w=f.length;for(x=0;x!==w;x++){let L=f[x];if(!L.collideConnected)for(let C=n.length-1;C>=0;C-=1)(L.bodyA===n[C]&&L.bodyB===i[C]||L.bodyB===n[C]&&L.bodyA===i[C])&&(n.splice(C,1),i.splice(C,1))}this.collisionMatrixTick(),l&&(u=nn.now());let v=Pv,b=e.length;for(x=0;x!==b;x++)v.push(e[x]);e.length=0;let M=this.frictionEquations.length;for(x=0;x!==M;x++)g.push(this.frictionEquations[x]);for(this.frictionEquations.length=0,this.narrowphase.getContacts(n,i,this,e,v,this.frictionEquations,g),l&&(h.narrowphase=nn.now()-u),l&&(u=nn.now()),x=0;x<this.frictionEquations.length;x++)a.addEquation(this.frictionEquations[x]);let y=e.length;for(let L=0;L!==y;L++){let C=e[L],B=C.bi,O=C.bj,G=C.si,Y=C.sj,W;if(B.material&&O.material?W=this.getContactMaterial(B.material,O.material)||this.defaultContactMaterial:W=this.defaultContactMaterial,W.friction,B.material&&O.material&&(B.material.friction>=0&&O.material.friction>=0&&B.material.friction*O.material.friction,B.material.restitution>=0&&O.material.restitution>=0&&(C.restitution=B.material.restitution*O.material.restitution)),a.addEquation(C),B.allowSleep&&B.type===ce.DYNAMIC&&B.sleepState===ce.SLEEPING&&O.sleepState===ce.AWAKE&&O.type!==ce.STATIC){let Z=O.velocity.lengthSquared()+O.angularVelocity.lengthSquared(),et=O.sleepSpeedLimit**2;Z>=et*2&&(B.wakeUpAfterNarrowphase=!0)}if(O.allowSleep&&O.type===ce.DYNAMIC&&O.sleepState===ce.SLEEPING&&B.sleepState===ce.AWAKE&&B.type!==ce.STATIC){let Z=B.velocity.lengthSquared()+B.angularVelocity.lengthSquared(),et=B.sleepSpeedLimit**2;Z>=et*2&&(O.wakeUpAfterNarrowphase=!0)}this.collisionMatrix.set(B,O,!0),this.collisionMatrixPrevious.get(B,O)||(go.body=O,go.contact=C,B.dispatchEvent(go),go.body=B,O.dispatchEvent(go)),this.bodyOverlapKeeper.set(B.id,O.id),this.shapeOverlapKeeper.set(G.id,Y.id)}for(this.emitContactEvents(),l&&(h.makeContactConstraints=nn.now()-u,u=nn.now()),x=0;x!==r;x++){let L=o[x];L.wakeUpAfterNarrowphase&&(L.wakeUp(),L.wakeUpAfterNarrowphase=!1)}for(w=f.length,x=0;x!==w;x++){let L=f[x];L.update();for(let C=0,B=L.equations.length;C!==B;C++){let O=L.equations[C];a.addEquation(O)}}a.solve(t,this),l&&(h.solve=nn.now()-u),a.removeAllEquations();let A=Math.pow;for(x=0;x!==r;x++){let L=o[x];if(L.type&d){let C=A(1-L.linearDamping,t),B=L.velocity;B.scale(C,B);let O=L.angularVelocity;if(O){let G=A(1-L.angularDamping,t);O.scale(G,O)}}}this.dispatchEvent(Iv),l&&(u=nn.now());let N=this.stepnumber%(this.quatNormalizeSkip+1)===0,F=this.quatNormalizeFast;for(x=0;x!==r;x++)o[x].integrate(t,N,F);this.clearForces(),this.broadphase.dirty=!0,l&&(h.integrate=nn.now()-u),this.stepnumber+=1,this.dispatchEvent(Rv);let U=!0;if(this.allowSleep)for(U=!1,x=0;x!==r;x++){let L=o[x];L.sleepTick(this.time),L.sleepState!==ce.SLEEPING&&(U=!0)}this.hasActiveBodies=U}emitContactEvents(){let t=this.hasAnyEventListener("beginContact"),e=this.hasAnyEventListener("endContact");if((t||e)&&this.bodyOverlapKeeper.getDiff(Vi,Gi),t){for(let r=0,o=Vi.length;r<o;r+=2)xo.bodyA=this.getBodyById(Vi[r]),xo.bodyB=this.getBodyById(Vi[r+1]),this.dispatchEvent(xo);xo.bodyA=xo.bodyB=null}if(e){for(let r=0,o=Gi.length;r<o;r+=2)yo.bodyA=this.getBodyById(Gi[r]),yo.bodyB=this.getBodyById(Gi[r+1]),this.dispatchEvent(yo);yo.bodyA=yo.bodyB=null}Vi.length=Gi.length=0;let n=this.hasAnyEventListener("beginShapeContact"),i=this.hasAnyEventListener("endShapeContact");if((n||i)&&this.shapeOverlapKeeper.getDiff(Vi,Gi),n){for(let r=0,o=Vi.length;r<o;r+=2){let a=this.getShapeById(Vi[r]),c=this.getShapeById(Vi[r+1]);Hi.shapeA=a,Hi.shapeB=c,a&&(Hi.bodyA=a.body),c&&(Hi.bodyB=c.body),this.dispatchEvent(Hi)}Hi.bodyA=Hi.bodyB=Hi.shapeA=Hi.shapeB=null}if(i){for(let r=0,o=Gi.length;r<o;r+=2){let a=this.getShapeById(Gi[r]),c=this.getShapeById(Gi[r+1]);Wi.shapeA=a,Wi.shapeB=c,a&&(Wi.bodyA=a.body),c&&(Wi.bodyB=c.body),this.dispatchEvent(Wi)}Wi.bodyA=Wi.bodyB=Wi.shapeA=Wi.shapeB=null}}clearForces(){let t=this.bodies,e=t.length;for(let n=0;n!==e;n++){let i=t[n];i.force,i.torque,i.force.set(0,0,0),i.torque.set(0,0,0)}}};new On;var vh=new qn,nn=globalThis.performance||{};if(!nn.now){let s=Date.now();nn.timing&&nn.timing.navigationStart&&(s=nn.timing.navigationStart),nn.now=()=>Date.now()-s}new R;var Rv={type:"postStep"},Iv={type:"preStep"},go={type:ce.COLLIDE_EVENT_NAME,body:null,contact:null},Pv=[],Fv=[],Lv=[],Dv=[],Vi=[],Gi=[],xo={type:"beginContact",bodyA:null,bodyB:null},yo={type:"endContact",bodyA:null,bodyB:null},Hi={type:"beginShapeContact",bodyA:null,bodyB:null,shapeA:null,shapeB:null},Wi={type:"endShapeContact",bodyA:null,bodyB:null,shapeA:null,shapeB:null};var En=1/120,yn=7,Yn={1:[0,1,0],6:[0,-1,0],2:[0,0,1],5:[0,0,-1],3:[1,0,0],4:[-1,0,0]},uf={gravity:-36,dieFloor:{friction:.3,restitution:.42},dieWall:{friction:.1,restitution:.55},dieDie:{friction:.25,restitution:.45},solverIterations:14,linearDamping:.08,angularDamping:.1,maxTime:3.4,minTime:1.7,softTries:10,maxTries:120,settleTime:.18,vStill:.06,wStill:.12,flatDot:.995,launchSpeed:[3,3.6],spawnSep:1.2,spawnClear:.7,spawnLateral:.3,spawnJitter:.15,spawnYBottom:.9,stuckAfter:.5,stuckY:.62,stuckFor:.2,slipMax:2,slipFor:.4,slipFriction:0,from:"top-left"};function df(s){let t=s>>>0;return function(){t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function yr(s){let t=s.reduce((i,r)=>i+r[0],0)/s.length,e=s.reduce((i,r)=>i+r[1],0)/s.length,n=[];for(let i=0;i<s.length;i++){let r=s[i],o=s[(i+1)%s.length],a=-(o[1]-r[1]),c=o[0]-r[0],l=Math.hypot(a,c);a/=l,c/=l,(t-r[0])*a+(e-r[1])*c<0&&(a=-a,c=-c),n.push({p:r,n:[a,c]})}return{walls:n,center:[t,e]}}function Dh(s){return yr(s).walls}function Mo(s,t,e){let{walls:n}=yr(s),i=1/0;for(let r of n)i=Math.min(i,(t-r.p[0])*r.n[0]+(e-r.p[1])*r.n[1]);return i}function Nv(s,t,e,n){let i=2*(s*t+e*n),r=1-2*(s*s+e*e),o=2*(t*e-s*n),a=[[i,[1,0,0]],[-i,[-1,0,0]],[r,[0,1,0]],[-r,[0,-1,0]],[o,[0,0,1]],[-o,[0,0,-1]]],c=a[0];for(let l of a)l[0]>c[0]&&(c=l);return{axis:c[1],dot:c[0]}}function ff(s,t){let e=new Nl({gravity:new R(0,t.gravity,0)});e.broadphase=new Il(e),e.allowSleep=!1,e.solver.iterations=t.solverIterations;let n=new qi("die"),i=new qi("floor"),r=new qi("wall");e.addContactMaterial(new Xn(n,i,{...t.dieFloor,contactEquationStiffness:1e8,contactEquationRelaxation:3})),e.addContactMaterial(new Xn(n,r,{...t.dieWall,contactEquationStiffness:1e8,contactEquationRelaxation:3})),e.addContactMaterial(new Xn(n,n,{...t.dieDie,contactEquationStiffness:1e8,contactEquationRelaxation:3}));let o=new qi("slip"),a=t.slipFriction;e.addContactMaterial(new Xn(o,i,{friction:a,restitution:t.dieFloor.restitution,contactEquationStiffness:1e8,contactEquationRelaxation:3})),e.addContactMaterial(new Xn(o,r,{friction:a,restitution:t.dieWall.restitution,contactEquationStiffness:1e8,contactEquationRelaxation:3})),e.addContactMaterial(new Xn(o,n,{friction:a,restitution:t.dieDie.restitution,contactEquationStiffness:1e8,contactEquationRelaxation:3})),e.addContactMaterial(new Xn(o,o,{friction:a,restitution:t.dieDie.restitution,contactEquationStiffness:1e8,contactEquationRelaxation:3}));let c=new ce({mass:0,material:i,shape:new vo});c.quaternion.setFromEuler(-Math.PI/2,0,0),e.addBody(c);let{walls:l,center:h}=yr(s),d=new R(0,0,1),u=[];for(let f of l){let g=new ce({mass:0,material:r,shape:new vo});u.push(g),g.position.set(f.p[0],0,f.p[1]),g.quaternion.setFromVectors(d,new R(f.n[0],0,f.n[1])),e.addBody(g)}return{world:e,mDie:n,mSlip:o,walls:l,center:h,wallBodies:u}}function Ul(s,t,e,n){let i=Object.assign({},uf,n||{}),r=df(e),o={},a=null;for(let c=1;c<=i.maxTries;c++){let l=Bv(s,t,r,i);if(l.reject)o[l.reject]=(o[l.reject]||0)+1;else{if(l.duration>=i.minTime)return l.attempts=c,l.rejects=o,l;o.court=(o.court||0)+1,(!a||l.duration>a.duration)&&(a=l)}if(a&&c>=i.softTries)return a.attempts=c,a.rejects=o,a}if(a)return a.attempts=i.maxTries,a.rejects=o,a;throw new Error("Dice3D: aucun lancer valide trouv\xE9")}function Bv(s,t,e,n){let{world:i,mDie:r,mSlip:o,center:a}=ff(t,n),c=new gr(new R(.5,.5,.5)),l=Math.min(Math.abs(t[1][0]-t[0][0]),Math.abs(t[3][1]-t[0][1])),h,d,u,f;if(n.from==="top"||n.from==="bottom"){let U=n.from==="top"?[t[0],t[1]]:[t[3],t[2]],L=(U[0][0]+U[1][0])/2,C=(U[0][1]+U[1][1])/2;h=L,d=C;let B=n.from==="top"?1:-1;u=a[0]+(e()-.5)*l*.5,f=a[1]+B*(e()-.35)*l*.35}else{let U=t[globalThis.__d3c??0],sx=Math.sign(a[0]-U[0])||1,sz=Math.sign(a[1]-U[1])||1;h=U[0]+(a[0]-U[0])*.1,d=U[1]+(a[1]-U[1])*.1,u=a[0]+sx*(.1+e()*.4)*l*.5,f=a[1]+sz*(.3+e()*.45)*l*.6}let g=1/0,_=-1/0,p=1/0,m=-1/0;for(let U of t)g=Math.min(g,U[0]),_=Math.max(_,U[0]),p=Math.min(p,U[1]),m=Math.max(m,U[1]);let x=null;if(n.from==="top"||n.from==="bottom"){let U=Math.hypot(a[0]-h,a[1]-d)||1;x=[(a[0]-h)/U,(a[1]-d)/U]}let w=[];for(let U=0;U<400&&w.length<160;U++){let L=g+e()*(_-g),C=p+e()*(m-p);if(Mo(t,L,C)<(n.from==="top-left"?.56:n.spawnClear))continue;let B=L-h,O=C-d,G=x?Math.hypot(B*x[0]+O*x[1],n.spawnLateral*(B*x[1]-O*x[0])):Math.hypot(B,O);w.push([L,C,G*(1-n.spawnJitter+e()*2*n.spawnJitter)])}w.sort((U,L)=>U[2]-L[2]);let v=[];let Kn=n.from==="top-left"?Math.min(s,3):s;for(let U=0;U<4&&v.length<Kn;U++){let L=n.spawnSep*(1-U*.08);for(let C of w){if(v.length>=Kn)break;v.every(B=>Math.hypot(B[0]-C[0],B[1]-C[1])>=L)&&v.push([C[0],C[1],0])}}for(let U=v.length,L=1,K0=v.length;U<s;U++,L++)v.push(n.from==="top-left"&&K0?[v[(U-K0)%K0][0]+(e()-.5)*.15,v[(U-K0)%K0][1]+(e()-.5)*.15,1.12*(1+Math.floor((U-K0)/K0))]:[a[0]+(e()-.5)*.4,a[1]+(e()-.5)*.4,1.2*L]);let b=0,M=0;for(let U of v)b+=U[0]/s,M+=U[1]/s;let y=u-b,A=f-M,k=Math.hypot(y,A)||1;y/=k,A/=k;let N=k*(n.launchSpeed[0]+e()*(n.launchSpeed[1]-n.launchSpeed[0])),F=[];for(let U=0;U<s;U++){let[L,C,B]=v[U],O=new ce({mass:1,material:r,shape:c,linearDamping:n.linearDamping,angularDamping:n.angularDamping});O.position.set(L,(n.from==="bottom"?n.spawnYBottom:.56)+B+e()*.1,C);let G=new hn;G.setFromEuler(e()*Math.PI*2,e()*Math.PI*2,e()*Math.PI*2),O.quaternion.copy(G);let Y=y+(L-b)*.3/Math.max(1,k),W=A+(C-M)*.3/Math.max(1,k),Z=Math.hypot(Y,W)||1;Y/=Z,W/=Z;let et=N*(.9+e()*.2);O.velocity.set(Y*et+(e()-.5)*1.5,(n.from==="top-left"?3.2+e()*1.6:.5+e()*1.8),W*et+(e()-.5)*1.5);let K=()=>(e()<.5?-1:1)*(11+e()*12);O.angularVelocity.set(K(),K(),K()),i.addBody(O),F.push(O)}return pf(i,F,s,t,n,r,o,null)}function pf(s,t,e,n,i,r,o,a){let c=Math.ceil(i.maxTime/En),l=new Float32Array((c+1)*e*yn),h=b=>{let M=b*e*yn;for(let y of t)l[M++]=y.position.x,l[M++]=y.position.y,l[M++]=y.position.z,l[M++]=y.quaternion.x,l[M++]=y.quaternion.y,l[M++]=y.quaternion.z,l[M++]=y.quaternion.w};h(0);let d=0,u=0,f=Math.ceil(i.settleTime/En),g=new Array(e).fill(0),_=new Array(e).fill(-1),p=new Array(e).fill(0),m=Math.round(i.stuckAfter/En),x=Math.ceil(i.stuckFor/En);for(;u<c;){if(s.step(En),u++,a){let M=a(u);if(M)return{reject:M}}for(let M=0;M<e;M++)_[M]===u&&(t[M].material=r);h(u);let b=!0;for(let M of t)if(M.velocity.length()>i.vStill||M.angularVelocity.length()>i.wStill){b=!1;break}if(d=b?d+1:0,d>=f)break;if(u>=m)for(let M=0;M<e;M++){let y=t[M];if(p[M]=y.position.y>i.stuckY&&y.velocity.length()<.3&&y.angularVelocity.length()<.6?p[M]+1:0,!(p[M]<x)){if(g[M]<i.slipMax){g[M]++,p[M]=0,_[M]=u+Math.ceil(i.slipFor/En),y.material=o;continue}return{reject:"bloque"}}}}if(d<f)return{reject:"lent"};let w=u*En,v=[];for(let b of t){let M=b.quaternion,y=Nv(M.x,M.y,M.z,M.w);if(y.dot<i.flatDot)return{reject:"arete"};if(b.position.y>.56)return{reject:"empile"};if(Mo(n,b.position.x,b.position.z)<.45)return{reject:"bord"};v.push(y.axis)}return{frames:l.subarray(0,(u+1)*e*yn),frameCount:u+1,n:e,tops:v,duration:w}}var mf={tries:30,softTries:4,stepAngle:5,maxAngle:45,stepSpeed:.06,maxSpeedDev:.3,speedMin:4,speedMaxBase:5,speedMaxK:.9,gainU:30,defaultK:1.45,defaultMinK:.45,entryInner:1.3,entryK:2.2,entryBase:3,boostOut:1.15,boostHard:.94,pendCos:.3,up:[.8,2],upK:.05,spin:[9,23],spinK:.015,fan:.12,noise:.7,outAfter:.7};function gf(s){let{walls:t,center:e}=yr(s);return{walls:t,center:e,inside:(i,r)=>{let o=1/0;for(let a of t)o=Math.min(o,(i-a.p[0])*a.n[0]+(r-a.p[1])*a.n[1]);return o}}}function cf(s,t,e,n,i){for(let r=0;r<=80;r+=.2)if(s.inside(t+n[0]*r,e+n[1]*r)>=i)return r;return 1/0}var Bl=(s,t)=>[s[0]*Math.cos(t)-s[1]*Math.sin(t),s[0]*Math.sin(t)+s[1]*Math.cos(t)];function _r(s,t,e){let[n,i,r,o]=s;return .5*(Math.abs((1-2*(i*i+r*r))*t+2*(n*r-i*o)*e)+Math.abs(2*(n*i-r*o)*t+2*(i*r+n*o)*e)+Math.abs(2*(n*r+i*o)*t+(1-2*(n*n+i*i))*e))}function Ol(s,t,e){return yr(s).walls.map(n=>{let i=0;for(let r of t)i=Math.max(i,_r(r.q,n.n[0],n.n[1])-(r.p[0]*n.n[0]+r.p[2]*n.n[1]));return i+(e||0)})}function xf(s,t,e,n,i){let{walls:r,center:o}=yr(s),a=i||0;for(let c=0;c<8;c++){let l=!1;if(r.forEach((h,d)=>{let u=(e-h.p[0])*h.n[0]+(n-h.p[1])*h.n[1],f=t[d]-a;u<f&&(e+=(f-u)*h.n[0],n+=(f-u)*h.n[1],l=!0)}),!l)return[e,n,!0]}return r.every((c,l)=>(e-c.p[0])*c.n[0]+(n-c.p[1])*c.n[1]>=t[l]-a-.001)?[e,n,!0]:[o[0],o[1],!1]}function Uv(s,t){return s.walls.filter(e=>t.some(n=>(n.p[0]-e.p[0])*e.n[0]+(n.p[2]-e.p[1])*e.n[1]<=_r(n.q,e.n[0],e.n[1])+.005))}function yf(s,t,e,n,i,r,o,a){let c=[s.center[0]-e,s.center[1]-n],l=Math.hypot(c[0],c[1])||1,h=[c[0]/l,c[1]/l],d=t.filter(f=>s.walls.some(g=>(f.p[0]-g.p[0])*g.n[0]+(f.p[2]-g.p[1])*g.n[1]<=_r(f.q,g.n[0],g.n[1])+.005));if(!d.length)return{d:i,s:r,entry:0,bent:!1};for(let f of[o.entryInner,.5]){let g=d.filter(v=>s.inside(v.p[0],v.p[2])<f),_=v=>{let b=0;for(let M of g)b=Math.max(b,cf(s,M.p[0],M.p[2],v,f));return b},p=v=>isFinite(_(v))&&a.every(b=>v[0]*b.n[0]+v[1]*b.n[1]>=o.pendCos);if(!p(h)&&f>.5)continue;let m=i,x=!1;if(!p(m)){x=!0;let v=Math.atan2(i[0]*h[1]-i[1]*h[0],i[0]*h[0]+i[1]*h[1]),b=0,M=1;for(let A=0;A<12;A++){let k=(b+M)/2;p(Bl(i,v*k))?M=k:b=k}let y=Math.min(1,M+.1*(1-M)+.03);m=p(Bl(i,v*y))?Bl(i,v*y):h}let w=_(m);if(isFinite(w))return{d:m,s:Math.max(r,w*o.entryK+o.entryBase),entry:w,bent:x}}let u=cf(s,e,n,h,.5);return{d:h,s:isFinite(u)?Math.max(r,u*o.entryK+o.entryBase):r,entry:isFinite(u)?u:0,bent:!0}}function hf(s,t,e,n,i,r){let o=Object.assign({},mf,i||{}),a=gf(s),c=t.length,l=0,h=0;for(let M of t)l+=M.p[0]/c,h+=M.p[2]/c;let d=Uv(a,t),u=Math.min(Math.abs(s[1][0]-s[0][0]),Math.abs(s[3][1]-s[0][1])),f=Math.hypot(s[2][0]-s[0][0],s[2][1]-s[0][1]),g=[a.center[0]-l,a.center[1]-h],_=Math.hypot(g[0],g[1]),p=o.speedMaxBase+o.speedMaxK*f,m,x,w=!!e;if(w){let M=Math.hypot(e[0],e[1])||1;m=[e[0]/M,e[1]/M],x=o.speedMin+(p-o.speedMin)*(1-Math.exp(-Math.max(0,n||0)/o.gainU))}else{if(_>.3)m=[g[0]/_,g[1]/_];else{let M=(r?r():Math.random())*Math.PI*2;m=[Math.cos(M),Math.sin(M)]}x=Math.max(_*o.defaultK,o.defaultMinK*u+2)}let v=yf(a,t,l,h,m,x,o,d),b=p+v.entry*o.entryK;return{d:v.d,s:Math.max(o.speedMin,Math.min(v.s,b)),cap:b,entry:v.entry,bent:v.bent,sx:l,sz:h,pend:d,inside:!d.length,fling:w,requested:w?m:null}}function Nh(s,t,e,n){let i=Object.assign({},uf,mf,n&&n.params||{}),r=df(e),o=n.starts,a=hf(t,o,n.dir||null,n.handU||0,i,r),c=null;a.bent&&n.pull&&Math.hypot(n.pull[0],n.pull[1])>1e-6&&(c=n.pull.slice(),o=o.map(b=>({p:[b.p[0]+c[0],b.p[1],b.p[2]+c[1]],q:b.q})),a=hf(t,o,n.dir||null,n.handU||0,i,r));let{sx:l,sz:h}=a,d=gf(t),u=[d.center[0]-l,d.center[1]-h],f=a.d[0]*u[1]-a.d[1]*u[0]>=0?1:-1,g={},_=null,p=1;for(let b=0;b<i.tries;b++){let M=a.bent?b:b+1>>1,A=(a.bent?f:b%2?1:-1)*Math.min(M*i.stepAngle,i.maxAngle)*Math.PI/180,k=p*(1+((b>>1)%2?-1:1)*Math.min((b+1>>1)*i.stepSpeed,i.maxSpeedDev)),N=yf(d,o,l,h,Bl(a.d,A),a.s*k,i,a.pend),F=zv(s,t,r,i,o,l,h,N.d,Math.max(i.speedMin,Math.min(N.s,a.cap*1.6)));if(F.variant=b,F.reject)g[F.reject]=(g[F.reject]||0)+1,F.reject==="dehors"?p=Math.min(1.6,p*i.boostOut):(F.reject==="lent"||F.reject==="bord"||F.reject==="bloque")&&(p=Math.max(.6,p*i.boostHard));else{if(F.duration>=i.minTime)return F.attempts=b+1,F.rejects=g,F.plan=a,F.pull=c,F;g.court=(g.court||0)+1,(!_||F.duration>_.duration)&&(_=F)}if(_&&b+1>=i.softTries)return _.attempts=b+1,_.rejects=g,_.plan=a,_.pull=c,_}if(_)return _.attempts=i.tries,_.rejects=g,_.plan=a,_.pull=c,_;let m=(b,M)=>[(b[0]+M[0])/2,(b[1]+M[1])/2],x=[["top",m(t[0],t[1])],["bottom",m(t[3],t[2])],["top-left",t[0]]];x.sort((b,M)=>Math.hypot(b[1][0]-l,b[1][1]-h)-Math.hypot(M[1][0]-l,M[1][1]-h));let w=x[0][0],v=Ul(s,t,(e^2654435769)>>>0,{from:w});v.fallback=w,v.attempts=i.tries+v.attempts;for(let b in v.rejects)g[b]=(g[b]||0)+v.rejects[b];return v.rejects=g,v.plan=a,v.pull=null,v.v0=Ov(v,s),v}function Ov(s,t){let e=s.frames,n=Math.min(3,s.frameCount-1)||1,i=0,r=0;for(let o=0;o<t;o++)i+=(e[(n*t+o)*yn]-e[o*yn])/(n*En*t),r+=(e[(n*t+o)*yn+2]-e[o*yn+2])/(n*En*t);return[i,r]}function zv(s,t,e,n,i,r,o,a,c){let{world:l,mDie:h,mSlip:d,walls:u,wallBodies:f}=ff(t,n),g=new gr(new R(.5,.5,.5));f.forEach((L,C)=>{L.collisionFilterGroup=2<<C});let _=64,p=(L,C)=>_r([L.quaternion.x,L.quaternion.y,L.quaternion.z,L.quaternion.w],C.n[0],C.n[1]),m=(L,C)=>(L.position.x-C.p[0])*C.n[0]+(L.position.z-C.p[1])*C.n[1],x=[],w=[],v=0,b=0,M=1+n.spinK*c;for(let L=0;L<s;L++){let C=i[L],B=new ce({mass:1,material:h,shape:g,linearDamping:n.linearDamping,angularDamping:n.angularDamping});B.position.set(C.p[0],C.p[1],C.p[2]),B.quaternion.set(C.q[0],C.q[1],C.q[2],C.q[3]);let O=a[0]+(C.p[0]-r)*n.fan,G=a[1]+(C.p[2]-o)*n.fan,Y=Math.hypot(O,G)||1;O/=Y,G/=Y;let W=c*(.93+e()*.14),Z=O*W+(e()-.5)*n.noise,et=G*W+(e()-.5)*n.noise;B.velocity.set(Z,n.up[0]+e()*(n.up[1]-n.up[0])+n.upK*c,et),v+=Z/s,b+=et/s;let K=()=>(e()<.5?-1:1)*(n.spin[0]+e()*(n.spin[1]-n.spin[0]))*M;B.angularVelocity.set(K(),K(),K()),B.collisionFilterGroup=_;let xt=1|_,tt=0;u.forEach((dt,Rt)=>{m(B,dt)>p(B,dt)+.005?xt|=2<<Rt:tt|=2<<Rt}),B.collisionFilterMask=xt,B.dieIndex=L,w.push(tt),l.addBody(B),x.push(B)}let y=Math.round(n.outAfter/En),A=Math.round(.15/En),k=new Array(s).fill(0),N=new Array(s).fill(-1),U=pf(l,x,s,t,n,h,d,L=>{for(let C of l.contacts)C.bi.mass===0&&C.bj.dieIndex!=null&&N[C.bj.dieIndex]<0&&(N[C.bj.dieIndex]=L),C.bj.mass===0&&C.bi.dieIndex!=null&&N[C.bi.dieIndex]<0&&(N[C.bi.dieIndex]=L);for(let C=0;C<s;C++){if(!w[C])continue;let B=x[C];if(u.forEach((G,Y)=>{let W=2<<Y;w[C]&W&&m(B,G)>p(B,G)+.005&&(w[C]&=~W,B.collisionFilterMask|=W)}),!w[C])continue;let O=0;if(u.forEach((G,Y)=>{w[C]&2<<Y&&(O=Math.max(O,-m(B,G)))}),k[C]=O>0&&B.position.y<.75&&B.velocity.length()<.8&&B.angularVelocity.length()<2?k[C]+1:0,O>60||L>=y&&k[C]>=A)return"dehors"}return null});return!U.reject&&x.some(L=>u.some(C=>m(L,C)<p(L,C)-.002))?{reject:"bord"}:(U.reject||(U.v0=[v,b],U.speed=c,U.dir=a,U.firstContact=N.map(L=>L<0?U.frameCount-1:L)),U)}function kv(s){let t=s(),e=s()*Math.PI*2,n=s()*Math.PI*2,i=Math.sqrt(1-t),r=Math.sqrt(t);return[i*Math.sin(e),i*Math.cos(e),r*Math.sin(n),r*Math.cos(n)]}function _f(s){let[t,e,n,i]=s;return[[1-2*(e*e+n*n),2*(t*e+n*i),2*(t*n-e*i)],[2*(t*e-n*i),1-2*(t*t+n*n),2*(e*n+t*i)],[2*(t*n+e*i),2*(e*n-t*i),1-2*(t*t+e*e)]]}var Is=(s,t)=>s[0]*t[0]+s[1]*t[1]+s[2]*t[2],Vv=(s,t)=>[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]];function zl(s,t,e,n,i){let r=_f(t),o=_f(n),a=[e[0]-s[0],e[1]-s[1],e[2]-s[2]],c=[...r,...o];for(let l of r)for(let h of o)c.push(Vv(l,h));for(let l of c){let h=Math.hypot(l[0],l[1],l[2]);if(h<1e-6)continue;let d=[l[0]/h,l[1]/h,l[2]/h],u=i*(Math.abs(Is(r[0],d))+Math.abs(Is(r[1],d))+Math.abs(Is(r[2],d))),f=i*(Math.abs(Is(o[0],d))+Math.abs(Is(o[1],d))+Math.abs(Is(o[2],d)));if(Math.abs(Is(a,d))>u+f)return!1}return!0}function vf(s,t){let e=[],n=[0,.3,.62,.72,.82,.92,1][Math.max(1,Math.min(6,s))];for(let a=0;a<s;a++){let c=null;for(let l=0;l<60&&!c;l++){let h=(a===0?.15:n)*(1+l*.1),d=1/0;for(let u=0;u<24;u++){let f=kv(t),g,_,p;do g=t()*2-1,_=t()*2-1,p=t()*2-1;while(g*g+_*_+p*p>1);let m=[g*h,_*h*.5,p*h];if(Math.abs(m[1])>.55||e.some(w=>zl(w.p,w.q,m,f,.52)))continue;let x=Math.hypot(m[0],m[1]*1.8,m[2]);x<d&&(d=x,c={p:m,q:f})}}c||(c={p:[(a-(s-1)/2)*1.1,0,0],q:[0,0,0,1]}),e.push(c)}let i=0,r=0,o=0;for(let a of e)i+=a.p[0]/s,r+=a.p[1]/s,o+=a.p[2]/s;for(let a of e)a.p[0]-=i,a.p[1]-=r,a.p[2]-=o;return e}function $n(s,t,e){let n=s*374761393+t*668265263+e*2147483647|0;return n=Math.imul(n^n>>>13,1274126177),((n^n>>>16)>>>0)/4294967296}function bf(s,t,e){let n=Math.floor(s),i=Math.floor(t),r=s-n,o=t-i,a=r*r*(3-2*r),c=o*o*(3-2*o),l=$n(n,i,e),h=$n(n+1,i,e),d=$n(n,i+1,e),u=$n(n+1,i+1,e);return l+(h-l)*a+(d-l)*c+(l-h-d+u)*a*c}function Mf(s,t,e,n){let i=0,r=.5,o=1,a=0;for(let c=0;c<n;c++)i+=r*bf(s*o,t*o,e+c*17),a+=r,r*=.5,o*=2;return i/a}var vr=(s,t,e)=>{let n=Math.min(1,Math.max(0,(e-s)/(t-s)));return n*n*(3-2*n)},ve=.245,Gv={1:[[.5,.5]],2:[[.5-ve,.5-ve],[.5+ve,.5+ve]],3:[[.5-ve,.5-ve],[.5,.5],[.5+ve,.5+ve]],4:[[.5-ve,.5-ve],[.5+ve,.5-ve],[.5-ve,.5+ve],[.5+ve,.5+ve]],5:[[.5-ve,.5-ve],[.5+ve,.5-ve],[.5,.5],[.5-ve,.5+ve],[.5+ve,.5+ve]],6:[[.5-ve,.5-ve],[.5+ve,.5-ve],[.5-ve,.5],[.5+ve,.5],[.5-ve,.5+ve],[.5+ve,.5+ve]]};function Sf(s,t,e){let n=t,i=e+s*101,r=new Float32Array(n*n),o=new Uint8ClampedArray(n*n*4),a=new Uint8ClampedArray(n*n*4),c=s===1?.13:.098,l=.035,h=Gv[s],d=[],u=0;for(let w=0;w<u;w++){let v=.1+$n(w,1,i)*.8,b=.1+$n(w,2,i)*.8,M=$n(w,3,i)*Math.PI,y=.06+$n(w,4,i)*.22;d.push([v,b,Math.cos(M),Math.sin(M),y,.0016+$n(w,5,i)*.0022])}let f=($n(s,9,e)-.5)*.04,g=[244/255,229/255,203/255],_=[59/255,26/255,18/255];for(let w=0;w<n;w++)for(let v=0;v<n;v++){let b=(v+.5)/n,M=(w+.5)/n,y=w*n+v,A=Mf(b*3,M*48,i,3),k=Mf(b*4+3.1,M*4-1.7,i+5,4),N=$n(v,w,i+9),F=Math.min(b,M,1-b,1-M),U=1-vr(0,.11,F),L=(1-vr(0,.2,Math.hypot(Math.min(b,1-b),Math.min(M,1-M))))*.6,C=1-U*.05,B=g[0]*C,O=g[1]*C,G=g[2]*(C-U*.06-Math.max(0,k-.5)*.25),Y=0,W=.95;for(let K of d){let xt=b-K[0],tt=M-K[1],dt=xt*K[2]+tt*K[3];if(dt<0||dt>K[4])continue;let Rt=Math.abs(xt*-K[3]+tt*K[2]);if(Rt<K[5]){let Nt=1-Rt/K[5];Y-=.0025*Nt,B*=1-.1*Nt,O*=1-.11*Nt,G*=1-.13*Nt,W+=.15*Nt}}for(let K of h){let xt=Math.hypot(b-K[0],M-K[1])/c;if(xt>1.25)continue;if(xt<1){let Tt=1-vr(.45,1,xt);Y-=l*(.82*Tt+.18*(1-xt*xt))}let tt=(bf(b*90,M*90,i+21)-.5)*.12,dt=1-vr(.84+tt,.97+tt,xt),Nt=1-vr(.9,1,xt)*(1-vr(1,1.22,xt))*.18;B=B*Nt*(1-dt)+_[0]*dt*(.85+N*.3),O=O*Nt*(1-dt)+_[1]*dt*(.85+N*.3),G=G*Nt*(1-dt)+_[2]*dt*(.85+N*.3),W=W*(1-dt)+.88*dt}r[y]=Y;let Z=y*4;o[Z]=B*255,o[Z+1]=O*255,o[Z+2]=G*255,o[Z+3]=255;let et=Math.min(1,Math.max(0,W))*255;a[Z]=et,a[Z+1]=et,a[Z+2]=0,a[Z+3]=255}let p=new Uint8ClampedArray(n*n*4),m=n;for(let w=0;w<n;w++)for(let v=0;v<n;v++){let b=v>0?v-1:v,M=v<n-1?v+1:v,y=w>0?w-1:w,A=w<n-1?w+1:w,k=(r[w*n+M]-r[w*n+b])*m/(M-b),N=(r[A*n+v]-r[y*n+v])*m/(A-y),F=-k,U=N,L=1,C=Math.hypot(F,U,L);F/=C,U/=C,L/=C;let B=(w*n+v)*4;p[B]=(F*.5+.5)*255,p[B+1]=(U*.5+.5)*255,p[B+2]=(L*.5+.5)*255,p[B+3]=255}let x=w=>{let v=document.createElement("canvas");return v.width=n,v.height=n,v.getContext("2d").putImageData(new ImageData(w,n,n),0,0),v};return{color:x(o),normal:x(p),rough:x(a)}}function wf(s){let t=document.createElement("canvas");t.width=t.height=s;let e=t.getContext("2d"),n=e.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);return n.addColorStop(0,"rgba(0,0,0,0.9)"),n.addColorStop(.35,"rgba(0,0,0,0.6)"),n.addColorStop(.7,"rgba(0,0,0,0.15)"),n.addColorStop(1,"rgba(0,0,0,0)"),e.fillStyle=n,e.fillRect(0,0,s,s),t}function Ef(s){let t=document.createElement("canvas");t.width=t.height=s;let e=t.getContext("2d"),n=e.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);return n.addColorStop(0,"rgba(255,214,120,0.95)"),n.addColorStop(.3,"rgba(255,190,80,0.55)"),n.addColorStop(.65,"rgba(230,150,40,0.18)"),n.addColorStop(1,"rgba(200,120,30,0)"),e.fillStyle=n,e.fillRect(0,0,s,s),t}var Af={bone:{style:"bone",faceFile:"die-face-bone.png",texFile:"die-tex-bone.png",source:"746092FC-64DC-44D3-A76A-FE1AF5B108D0 (1).png",dieRect:[108,166,383,404],pipColor:"#18140e",pipRadius:.0878,pipCenter:[.502,.49],faceInner:[.1807,.1683,.6436,.6436],pipShadow:"creux sombre : inset 0 2px 3px rgba(0,0,0,.75), 0 1px 0 rgba(255,250,235,.45)",texSourceRect:[171,234,260,260],texScale:1.9692},marble:{style:"marble",faceFile:"die-face-marble.png",texFile:"die-tex-marble.png",source:"746092FC-64DC-44D3-A76A-FE1AF5B108D0 (1).png",dieRect:[607,146,432,437],pipColor:"#151411",pipRadius:.1008,pipCenter:[.5061,.4938],faceInner:[.1693,.1579,.6728,.6728],pipShadow:"creux sombre : inset 0 2px 3px rgba(0,0,0,.75), 0 1px 0 rgba(255,250,235,.45)",texSourceRect:[679,215,294,294],texScale:1.7415},obsidian:{style:"obsidian",faceFile:"die-face-obsidian.png",texFile:"die-tex-obsidian.png",source:"746092FC-64DC-44D3-A76A-FE1AF5B108D0 (1).png",dieRect:[1153,150,408,417],pipColor:"#b27523",pipRadius:.0978,pipCenter:[.514,.511],faceInner:[.1823,.1799,.6643,.6643],pipShadow:"relief dor\xE9 : 0 1px 0 rgba(255,236,170,.55) inset, 0 -1px 2px rgba(60,30,0,.6) inset, 0 1px 2px rgba(0,0,0,.6)",texSourceRect:[1225,225,277,277],texScale:1.8484},amber:{style:"amber",faceFile:"die-face-amber.png",texFile:"die-tex-amber.png",source:"746092FC-64DC-44D3-A76A-FE1AF5B108D0 (1).png",dieRect:[1678,157,396,414],pipColor:"#16120c",pipRadius:.0889,pipCenter:[.5045,.4982],faceInner:[.1787,.1739,.6498,.6498],pipShadow:"creux sombre : inset 0 2px 3px rgba(0,0,0,.75), 0 1px 0 rgba(255,250,235,.45)",texSourceRect:[1743,229,269,269],texScale:1.9033}};var Tf="data:image/jpeg;base64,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";var Cf="data:image/jpeg;base64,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";var Rf="data:image/jpeg;base64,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";var If="data:image/jpeg;base64,/9j/2wBDAAUFBQUFBQYGBgYICQgJCAwLCgoLDBINDg0ODRIbERQRERQRGxgdGBYYHRgrIh4eIisyKigqMjw2NjxMSExkZIb/2wBDAQUFBQUFBQYGBgYICQgJCAwLCgoLDBINDg0ODRIbERQRERQRGxgdGBYYHRgrIh4eIisyKigqMjw2NjxMSExkZIb/wgARCAIAAgADASIAAhEBAxEB/8QAGgAAAwEBAQEAAAAAAAAAAAAAAgMEAQAFBv/EABoBAQEBAQEBAQAAAAAAAAAAAAEAAgMEBwj/2gAMAwEAAhADEAAAAPsTDPz59QM07T5WJqT1PK9jsA7uznE0T40hzOzpFDC65UilUS1kTLztwlKfJNZJWPAzGmf2ikjAtaoSY6UiokpTRNl9BFMFkefrd1eYPoh2vOZbjNdG/lKylXNKZh6QLjIG4VngIVQ/OpesWLZjBjpSzMtNQVpgBUErdDQwGI5Rxr0ZXjvPc0LJYYZckbOpGrZM19TdWCM5eiNAdHT7ynSkszJKpyq5aEpFs9cJDJHMfUU7tIKQ0iDehfGeVNGAhL1I0cvGYI9IuHiCqZiYAHlM+VrOEJGt3tJTR0lE8Wcps4GJMoS7EXPajVPmBOuketACnQ3UsHKZ9JlUrAxYMysxq95n3mjoZLoXRj92Cc7FtAQNk7SQ2avmtS1REPCKO4Vfoq0by2SNM/ELOfZRptEeQFWKQ9uU3hJ62gDMKFAwMrxAyB0zdHT7uoxJTImtJUJs6pKXpLI6Es1nPBGsZQnGub4Dyhic/rEejzl+rMz0cyUsvNsyUwZ11ztYtm5tUaSVJcvdwNKpXuVOw1SpZShmIlCSAseXjcVaBnm49UhksspalnLRce6zHxMaZnNblP1p+AtCiI2ZMQssaYcappT0MTwoM3BrRrobSqAdCEUj2LQxnnSQTsUdDhUFtLMLFU6FrcMLQ0dSi3WYnspY0x5143vC7tnnzO5wdnZ13UdE7l6TFsZUnUDlwiZiHexN7Fsc+muaL95VxgLOItZn1qhDyPofA7UftrfXNndzgHOyltCdEvNk3Kv5gu4O4pmtlMWpxZhdXQ04xml8AlyJ3RdsWbVgHme34vW9DqZbLFC3GsNiMp7yiZPZJsswXc41Jpod1ZDmmM9CGqmjF0JdrDg4Tmod0wxub1xLNbMohTPhbPzjQa6XKTBiKnwvpPnPbz9O+Z/k6hmZhLsOmmoyRUJJuqxHYaoUI9jZunp3lrcztyTLdNKenPl1p2XszXKeQs7HMzOA1SGcWh3Zjbh6Emp0TGwDWRVp0kxY0etCEkinZQ+FW81I8q20/pzw09LpFQl5J6kNZ83jPbWJxZjwGctkxWM4BcR4Ooe5NTRHcJYzd5mYDN5bXAGiqTz3WuMtywOsbhRQWBxZidoEOGjcrOIGbqQCnuHRrvOr2TG5Em7xrxKcfn1+n7x/Q3nPPvC0+W4MZVxmvnMvPKiguhHMTCKtZqxqpq0k9nduN7eFmnctIJCtNNWNZkzk4O81vSZ5tu8j5voIWiazMBNxkCYizlq3CfD0j3NLuwsyHrbJpr8/thvnS3601jE84EFm2Ct89EerZNWZl0+ZrDsLuIluHu4hDU1aW5RU5Gra/H9FqoWhm10leUQpDMScq1RkDmZ5/pCnm0O7KviWyGGEhpFrLt7eUztd0zDLQFsw7qKYw1m3i7z6W0+qdmHIpavpmKysuhHzpyFgske468ilwaaQPXIPndkYO9hPufo8xbNt8Slp3kXB6segDD8uhyjs0NJ5y2JtBNOdmhI0guuIXJLjtaPaAy6pubANTKcO9iQ8wmXO2R2gEkeTCMncA8a8pr46mpEuuUEs6WfK6RLDsrDWBMW49AMW2EnvThieZDjXjUvcyZxsTokeTtBOneU4WK5IvnPrkeauQ53YQF+ZZhom1Mom1nrPt441MJZFzCwCJqT7mpGkeesW7OuQJQ1VVDR0FvFXKZ2qyi4VbuxW6gogr6Qc3oHn5rM20I5aExMeZhJPZPmWhJFiTlAY0OG3pibO7UmmFu52F51ep0+9TzzdWa2olZzpBnLSlHkvHh3kBYGXOEyMt7Qqha8pEgMaVWHM4dCy6R+ak0IsyqNqAeaTjlUw2ofQGvpI6ubWEmpjPJIxoLPntqVq1UaS8LRm7GqznGJ7R7U0dWZOWlfWXp83DvRvCfQS2X2akbieOmIAuW29r+mZnasuHjrMm7VRhBmPp8xpzFFHdmsZCTngFsgzdilSnIW9PvJILue9LDjVUJ6Eo06IbgzhpaILdzN5B1szQwk5J5h3DbmrNykdWr1brCk2asZzeuFGhJWiU3LYPQGN1ozdZOqU828s6Vje2N1Dq2VoZdOcsrAa1znYkttgPoPwNozW7N3msVNJeN626skYYoQJMAUBKWrRlXSlpoXEGgkM0dTs1VMmPCYuc5V2hmwSbqWDupTkZsonDeopvj+lapFdfG5DuLeNaL4liLlMECatCURrgdNVRCvM0klT5WJaH2PN9Pqczuznp6UYUMd2NqeXdsDPSqJqj1gHCxrkbyIqlrHBbjTO7sqyIS5q10x0+lRLSiuomvRTVnEOP7T5y/RHuQbXtObHRxU9Unm4hxbg3GkDMKzy2CqG7hBphJT7uraksxKTVtCYCTyXqOAcTtnHO/RkoDee5guTE8wjE2WWkk1M09TdBVP5e0NC+rEYxtpWWYpaVk8cnijWorllk8yYuot+FQUZuLVsyp+eVTU6uDViZowMZmD0i9fAFcrEzlsykeTbGj2Y07gOF0r2sbowaqkSKqdpRDsKltj1YahbWTtV2Kyd1ix6hOxtkbTOYDMrONOxQGGVvTR7stKjZx0KBQVqyrqU0lieZWKaFd2LpOditJQaM1qzWUKyGATwDRfAJOaqx8z0t2ysOjqVfkjfuOe7eyhndKezsOw09sBiM6Rrxq6tq8LEmWVYEdaBPjOx8CsparhPNCvMXZ6L0ySXn1Y1OWXCgxYtuFgC7LnaRAogZS6EdDSDRak9y4lm0VM6gq0MgJ2gsL+Z3nct+KiqOmxVys1ggYvjscPJnX1A+ZWSmWiybaJ+ZV1HuxuI080hlpULXzK51nAFFBQndGmjfSS04/GmVSP4zNYORqGnoZ2lrM4uDGjHuIQ4RKQR6zDxpGAOoE0IpZ4rK2iK1yk3TtxlpTuIMrzWZPBR6w1w5m5WdnWY1RKnbumdFyughurl/Qt6FRSVwaGoJejnLbGw+lrKdfJQzeqjoedYIZ3zAbz1axDLG1AnWTKc8aaHDrPKpnytRXPqmXSrGmCguuWnLRoals7KEaMacRDD4TMcMGYs3uyrIHJ5voyO63qokrxnxajdrXNVPzntTTvMkzVmlyNe6itq3rgR4QUXZlDV0y0mJSnzXFRjh5k5rcb8P0G70l2ppxl6mJTO067lgNc2OwinRrZXSzlLu65DuHWVbwjzHSNi3PNFR2uMMMwuYlusqmfDjRHFe61nZyMIX7EKJ3QRQGwG6vCfF2qUiNem9CVyLFPiFjJrawfRa6rVb5vHNzZoFUzp6ZIN7CSWBz1wUSsVCzqbLp8udhFmkGshxluxFyN4U1L68tyR1v0efzgWoZzR7O56PlFXCWtC0yGpRMsoFYt4/tz90aiUPFs4e3jFuwZ8aKtAC1nTQ+vJolbvV4VZvAsnoxJx289C1W7G4sczUiedLIUYaexWp3YRYrnZQ1TK0TBME+1GKz1nWT0R5bL4es5k7+SwN4gXUu0xZ9C2YeIVM1lrHZnYj0egqpWc3DJSES6KHlB0KO5IEt8DT1ed6rqY/Q8/WatS7msEQrWrM0452ueFycOpb1RtETTmGpMJWC1LRJLCKsaKdFA6tzgsQ0VXl+tt3ZfRDz60sLOHcp6pzGxLiET3CrljUjAd6Mv5m8XtT0P0AalRZomg9B2mS0kmXKYmoWuSdGbL6Ws+bZO4gYsqEkmrjTuG1WpstV3Z1q6MJgdtal6iMCXR4QMtD3apLSS5YOgkRUJt0iwLKGR0Z0QtUQVIHc1wPxKzDJegnY17EwRCObNMtS83a5yQKlSn6CYBuVDQDTNcvOk4a5Q2KvOgW9NCSN6TqUNxcmjSHdNM7V5SxhUnc4S7Fs0e2DIeckxbUWFA6JmtylpernsApDKrDHYOcprKJzIWgssa9G8jphzcJYK4pnbDUfUPULQQeA7wgT3yP3kWpDDqnBnQKqDCgTLoTZg7qHzGTGqVorxbEk6hogb8xLwuzpINWLgMNZ4T6u4eg3zO2cal5lsAcbFw628SwZFarUk8pGC4wcu4CxYDkSh409JG1JcIMGKZr2AwDxpqRDU7dUT0q3GtavKW8SrtJAF53qTdhfO0VlvQ7ku2Ayf0aSWK5JqzuezzX7yg82h7jrgTuh3cJNWns6M1mWdm0RCSarjoCPkpULoHSRs1Jdz328ccFCN5m6jpHcysYh0gDMlmobWTsDKTVMzDonXMA3Kg4FcvebFEWrj1u8LYhNWCU/PeNmznuxA5vLnysLSSwFczNzdQ6tmarKZz7lYDWuc7FFtcLOg8M6tYLc2+cyeaj8j09VRJ6w5PayhpXKjWrKqqdxrG6Og53YPBspVMmLKwHNch3LzaPO1KB3UmhQbKEAXUnd5XoWqF5VxgVTxZxhC+1ci1ThDWAxKZrDmy1//EACsQAAICAwADAQACAQUAAwEBAAECAxEAEiEEIjETMkFRBRQjQmEQUnEkM//aAAgBAQABCAAxBQKRdx1ygACoQww6suOGsnBKP3/MpHQySNrByKMOdQ6FeqXbXUt+b0cLiNM/2qSqf0i8dfHjCrVWpd2CP+fjReR/t6mjsKFOoTuJ9OCXhUMpS8o3eRkOpOO2ossN1AzQqcVwRWCIFsPjpYtkCgUihl2MjJfqrCrwkEXkjSWTkTK/wr8JVDsoyWP2K4w1qnlcrQYOxBZi8KF88OCWbbyXLOHACRIvcRVQHJN5HOUYiCZnQJyPY8CHVrw6j5RNUgvpYhVw0VzQg4sgHMMYLEg+OnCVVv7LAjULqw4wKKFxf/Z2YCxF4YE48llLfF2ZDRPGDLZJ2P4FpNiiIGByVNyDlapWK4W1aRSQSEAJwKykkMBwZuwYqQUKWuBn7TN72yap1XXayY49eF1XbTI3/HgauE6E8Cqass4IrAA449j0xDw4zPvkPjRxTtOvXFKA4IUySigMIH3NQcJC2oKHWijSBCoCRA/8w5YVAW9cdOmyC4tjAt4E/pY2IY7KAGtSe3go9DgnuKldx1UGgn/CSQ52tjqT8/R3SmXQ/F1BBxmQjpsA6pbXsFBGDnMFlrJYB8B/wxC1WwamMbAmzcd5JZY4Uk/IuIluPCDVCQoNQJCrqMUanCTdEUKpkBazqoXBLX8tw3TJoXBRvWmEiyOVJBaNBq7s6Uw0IsIVRgcZo2sFmJjIRSSpBQDUHN6PoGYtszH2vLJulYkEYAFcHJPzVORwkn3aJTQwqUNGOq1yW24GaP4rEt6lDoCuG+EoqMox9RnALAN4WBupApAKkcvJBI4vEuNOSv66rH4pIBMcahvc6t8ABIzVdyM7g2vASDgKnCwWgGJbuKwY4HtqWMbL0r7a45JAACkdXYCzipsdsmIHRG93htTTqReF69cYm7xl2wI10Pyf+urRxnUgVsVAyZiwCKnimryOOMWWOp6FqicSrYFmpeIxJwLsu2EYWA4LB7iE/CrRsaB/9RtMYByDmpux/AEY4VgAqKCaPrloRRA0+O4H28uxioRwGN7NEMBhdSuBiqjAAKOJGFAONQa8YixqO44XWgO3Yzp5lKovLDHB/Hpj/wCyooUhgyjW8Aq8D7WAb25thOoxgCmRRn7l/oSCQq9wsH6qjfuDvBKGj6P9w+t4GNXlUQQR6AYABWKgQZ6qxx29vVBsKydVoBKYjEz9LIGS2pGJ5CtM0QZW3Ull51RzNglYGZ2AyVDsujSpGAuSPtdIaWmRowDdlmsZWSe1Uo2ABXuSgothZn1OBiRthHdsH8M/sXuwWs3BPaoCgG0rGDdC+2uAgjNg2a7AEqtG8BIYHCAaJJthRYa4X6QVQ1YVCOMavVVFnKCjpkReAowtgVYizxTeRvGeCRmj+bXbNGwKnUAhbxQ9ZAZBYk/vrO2vQwP3WuDRtQMdGH8XLKRihHF4XRcfydWUvEY0Z5BHIj5PJrHw2qKzReOwAeRlJfoamzQSZJ6NiAMgYMgq8Rwow2ekWfrkXisinrtqookt1lZbYqoNE4A15EZVch1Zm/mC5FZ8/lu0PwSK42xNenKuzjVdgj+xIzWBkZYgWBY49tWRgHKGxt9WYYCCCcDk3l23A+wx+1UarI5vYfM9G+yqpvUJ0tm6MpBbxrB2gQxAjE4RU4/wIpFIdQzHrXIRn/h/ZoDR/QMu2IyhSc1DWWdtW44FAj8/2l99FKi1UJ8k8ht1RGRIzGXd3kYnEcUVYgHEI/jnmHRLHhlusT3IwP0IZqWgWO1AuP6CWxIbZaotFYJMUX5E0CLsTAUCPxkvYPcrABqZQFC1WBlqnZDZzU6k4HkANKF17/5hF4oqsUFfgJuyw/vGWxgiJF5qfmOV+DasDCqzZlPIyu1hwXbHHyyulEj7eSojEMGQvgiAFFSisVEjDXsBLPYoySA4/v8AwC18LIyU7KaN0UG2FpCuaqEIILqMhQSrseLgpAWzxoZIEM8g5d24PAodgTTWbBB7h/5VYGDtg+15YJxrahh+UdaoksGaw6q4DYQWGLGAtE6I5GSMKOREtJSws0hrAuVWM2v8i6Y88fAmkjnI0N+3AvAzE5EGwuBQwF2PO/WHsCcUhQSVNm8dSx4/TrmpoAoSpKmGIi2Bj5yiSLkAJvGIrbGK2SRKR6qGtckaP5gA1Nroi2IS0mBR/Va2A7hP5tJF9aTykZwsbrNIDkSsOlgXAGQ+gKB01+S/rNIkMIlkkA3D/wBGwq4NrsK7NJqxHDSDuSRmN/0UOf6VS3Tz+2AJGSBarNRV4aJ6X04qtYOSMnRigdJUItnIXUj1klIXivIpDZKFfuNEjjUjx0C8F6URHWdXEUE58zn3IpKsFpFAoJvfd0+Yut490SppwTjE/mMKgAHERqBVPWiJZEYULwA9JEI2sHS9TLSgKpjcqCAgVbZn8dT2JwVGsspHFSR0YXMiubLwQzDV28ZAAVMTsoxYtaVa0NEBRwyltGKeMjwQlnUVRHrdlGs0SNaulYXla9yz9wuW5hFDkZBUYft4xU0B/wDte2FF2sOVXhcaLS6Oy2qx0Nmkbxwxvwv28BAJI3EwGq+p1xvzVNM0YizW3zUn6C4NYwZiBgvmWZDQ1a6zeJTUiODZC97l0SDrjq5HCiovFpayTVBYMpVQACQBWx+BUBa8sM5GMte2HVx2g4pv+SFbBtheeZ4vj+TA6Hw3k8NEjmU/sLC//QyGPUIv5mt2/Pb2Gt+xZWC7CVWYbkhmUHI2m8mf02bbYqABwI1XhAIvLsAEBVFsW2zVq3PD9kKCIqIJZF9HtjWf4o6nGa2AyQlQGwBZB2rsEK8allsuLPkQQTxyRuI46EZiEMPMZzK1JoVXZty3Aq9Fap/LGpspi1LOfwS28dgIxsUZyDknjowDMIr6EHcI2vAwvP0tqxm/x+yjAbNmlRaKiqxVWryx0KgskqbfuK6MKxgoPSzH6iBVseV4w8qZVP5xPSPG0MQokvM9oyfkuxZzIKCtowI9F92lYv1VR5HAX/XvJX/S/GSFPGj08SGPGHKyMfKllIcBSbrN4407+1HthvYdb+Umn8Qw/rAoJFjZG1YqgAogf1oSTjOWXTIyKosBdsWPcjjAG2efAPIf88WK5beV439SkiIoCuxmOfkwrDHrnNeK1/yWQhiqEK89SsUIAXZlAxJA60WVk4IwrNknSdJFMYJCASKcWy1FmjUAAqD1d/8AiDkHf4y/4BOKhRiy2ZGKlYtGrBGXei0YA9pJg1KtKSN44gHZpJXjkIsTKgpTcxvPxcEAmP8AIYTsLz9VVbaHypZ5vw8UwrN/qcs0qSMPgjIUMDIY7AJBAo7cUCMg3ixki8ZdFsiFpjZjRFBGP7+oWZYk0xTsAQ4QUy7f/U8GwFE4I9WFaEtWGIAdkmAGiEA1t5BCRiPPyBUAopUkZ+TBgGZq/l/uQ1rgKsLElnuQIIULYIwZWOKpHykkGasDiGukGEuWBkZAxCkuNyRqCwScSHoTbGKRUqs6yVEACq2TMhjOIC1KZ1IalAtQy7aypkvkopCop2FvIya0Z4Xm/NU8pgdYwYQRWRq38MWJhJ7SyBbLDzFk4SygbLMxbgiZPA8R1TwInM0pyKH32JUq/HYqaJIUUoDUDig/xO7xnXHWxeIpPMnYArGHnES6ZHGW7IKVaUuoGHdeq62g1jFrywNSJfIRBxSX6zsoUjJo2liVI/zLsCSwTgR9SCCWfruoH8o9QMr2wIBbMzsZBqo98LgnGF0yts9Nm5IpSS68AJQ4o1JGbAg5+YVicDMvcdbKsqbNKXAl2PsYwiCQkEgZL6LeI/6rqJZXSlzxZkB1eYgNWTyLGmzweU4Q4IyTeFwPVUkKG0IZ+s6Kppk0C1n/AGJyOIF/1afyHfyxGkCayvqsiD+TDfoKknhqKs33I2DK4BAMQsmKUuWz9mIK4I2X2cQJtu8lNVq5BrD32IJ1GEareI1gqGdo1rIJlDe8xA+SOEjLHx/KYFmF02UoFDcR9xHJPsgBY7bf1gr4XK1rmgU8pw22bkqAURm6d5LKYoSwMHHoOzuDRiKteFTD1mf9jzR76zGDhRSPhjThxy7Gz40itaNNGWYjJVeCnEU+o9hN+rY/kBiUzzEmm0KxsCosfyIyh8UyCIECN9r3jA6SCCMTSQ6tPX8RL+ySBEiGrGnRAoLTq4FLASpwRGSQBHVozo35ADZUiWtiFC9FSO2yyCV22cNyixN4gsgEn2rIpApppULGsMbRj9DHNXWM36MRkk4sx55iyzRgR+OajVcU80ySQgBF9rrFDrkRdMDAnCS/AEAyM7E7khTSs1reJMCl5u59gVVvsRIJUhuk5JIZMkk/RRa0g3InL1c8bNKCy2vrmkfGAU62zKoBYGayVIkDDV5Yo2QthlRFAVWB8kKoUIpupr4p2AUSyM3oo2Jxf0Xhid4xTB1u8Nu1hrCs2QvJICzpw8d9iGZ47i2JXUg5FM0bbrTTGzFFIj6P/wD5swxFD2GHDk0giYW5DHbB01jKgo4pJs4APpMlcIcm1ZkRlJxnSNfWRl/ZSFTWyzfqT6So6oMEdquKgvurR/Kf6wQbW5PSceRiQMP+MVgAcLu1bLGqkEggDolCGypZ2bNyOYse5vPIMfjxtK8H+p+H5a6LHS8DeygBnpQBN5FFTg8ljCFwvfyT/Uz/ALw+PFHNJvqQhUe34Ix2xfFSJt1A2osQ6GhKrrqMMd1ixg4d4zQ0Y/yjiRbZ9ukqSWfVlXvrVAkfqWHt+1PT+QdEDBIpWClozoAM/UnJNnO4V42X2eXQ+jHY7MQL2xgkcQxZb/kjc1x2N0JfK0lEY2ewMAIFlokc7Z/tYw/6AAsBbKU6C5UhG/5RS4oHzFmo0TLysI2+EkfWog3/ABUWbFHKasoIlFLakxUXbVgBFZG1SEM8hiV5C7Dzj+kipAFAjUn4Gd2cVPKn4uz+Nt5cCyu8pUABG2sgxQqrFFhok4rGqLyIQQsMkethAW6X9yFzclgjXKfXBRGLNdgtLzXChf8AibQ9k+WZJBGqxiNuCmCasSAP4tEqhskBNEdI1KqaygVskKe5KAnsShpaESpRbyJGd9ch9xZUULxe4YkFkGLU4GYAgGRTaiF07iW/RJ2kxojM6yYDeXf30f413eKCO4zsx6B93iTYF2tF4BJ7U1EnFARsAsklHRAf1lsliPPmk8mWPxI44PyAwBCNmklv1RdvheFJl0eOJlUDJg8BDFp4Wh2jgt1a1BvrG+4qKEJyDxIoltKe9VoKAD+JZ/1N3l3/AC43surbYoaMhlZ929piogkZvDVjEJZELj47dGSEFS2bmgREx4SdK6dY6CyWpvE0C/ofJqYNcTfnAseAWuGBTwr45DACSkOfqhWxGdibK/1jd+Kg6+Q+LEuzrTA0uuoIYISAFEZYjPJ8k+GmiwO0gUtLZ+JsD1mCgjH/AFkpI1GihM9h8CH6SrBaVeHqPZK5MC+OW/MuPB8R93meYtGdMMZ0GDRF6bcXhFRgZHsv1420O0i/mugjjdQKKh0vFitryUWvIiUQX7qKX+ZzUkChEXNDzfMbxkMCwMXomW9rAPKMzAKVyZPJ86aOBFC0FCNMHIwIWx9DSKyMjAgbqvqokUg4ReKoce1of4zwmUHWLx5IF9gZP6WUAe0cgkOMutlmQAcRCBw+y5+TE1knwgQkqt4Nlsr1zWI+gsQzDQlpgJ22cDli1AwSUaMrKp7GFRxLGFJ7jKSQMABoY1j1CoVNEwi9hsXNY+8zFFhBA0aULLwv68zQlgToysLeRS4OP+aVVu6atJEJFOBnUBM/gCpCmjVO50yJipptnJwF26ok/NPVJwsN5IiyOXb4CccrrQRypKGeWJLEkHjL40v6QpGV9hrzBpVMPx/o/wDi7r1dwUvEIHGkdVJ1jFH1ZlQk43kf/XVCgKMAw1eF1ilaM2XNMVBFHYoNc/iMH90VJOuISjEMWctQBduKkwBGymwdHJB4f0YDFWrGMqoDapy8A+AqbYAaHai6EgYA3MOq0Mn9VoDwmnX9E/M6FMLbAgLwezNsScUWC2aOeklbCY0ehBCkBfZ0N2v5sG2I1f6ylRtlytxUWhgBDUJHNVGky/GH8SFYkG1kEjAkgCtMkCIpGLHwUvWW4n9yhZAp64trxiaswyGQAPEHpsrcls/NnFmZGdMUmJAAB9yUgAKHjYganzBGVimkVQVlVKKhsNmiXFEFqsUdSFvLkNhVUgm6IbjNShU9Sw2kf4FkXYatD/wKExqeirx1w/j3YICjexjG1gqeE/4OKxulK0RhiEgrFuHhEpUMSop9c8hCHAwJzCjk2N5F5kahCHyeTVAQJLUHIUEnS5/oKubk8wgqcPkRghcJ3A0gRlBsaFuyPsaWeL9FKGN/yXQmP9G9ZINXph4zq1oD+a0RQo5X69JVPjTmwoBPzF/SYUfyWOjjSl2OqhnFqsZY48BboEIUGmeuA+PEz/ozqdeRKwXsY2rb8k/QyNsScD1zCK6GmjUVmwcekCMGJZwFYFzW9qVVxWBdcjDA2HkLsSVkHQWYDuBiegUq9COHsx6p0SAH2xSQuxa5CSQAy0SQGNj+wXZ42xJwFokbtZaO6OSRFkoweMJQcOyMaZgFOKSwwCuYUZ6yJVdqMkpEtCFxLRxtUe3/ALJDIHyuYjmJjTlmO+fqCMI4GJbTIarGHtZdwFGypYGpeOPjT/6hJ+9Z4DzO8rOsZ25pqLG/cP8AGw6gg0im8VVIvFUSNWOpD0WJUVgorwCsKFhWIgLBMncrIFEMgkq3BCg4tOAMr1wDt5f2qBOSx7nijQ29kvYsLRZ2tQBE9+hJPwEBhRiTS2ZtHLYWttcYkKyqomiUrLEqtkmsa7Z49TpudSVsJx/WQhTRIBHbodRy51AtSQYpAoILptWRr0HJARRwAOLLA1eLy8u+hSDbZJRbcA0Qcl2LhgriIKRIY111Kz+Q94F8lgBn4Rx9diJHAAZUUER6TLvjTW1AuBkknqKjCyscBqQqwPKCObAAbVqa/oyyuByTqBanscgQttIoYdRO9vnI3Dczzv2naMQo5+G7ut79cvRTj+xJZJTtWKv94GdWrAA+RjUc1DdDxlvrIqgnPJlIOyxR+ilnhLmsClOD9EJqRI4wnNPxAKqQPYN0mya6VMLglv0BsKwNbYZKQHEkWVRZJYgZtzI3UgnPKHkTeXHJEHsHLsEgSb2oclFpv2K9xEE/14BGAEQ6qNQ7IaxfIkjNNIpcW0d36klmBAtTgoYz1wbFmIMY0k3yUfo24iJThH0ZKFkIXCDEBaNG/wDLdQSoYEgnBJ6G45RIurMxvXA6KlsCSgzT8/gps3FaBlv44NLTAH4RXzx9SMZNiKcHcUbrkSn7hajWTkyMaMUboM/koOCQAY7hz2aNDTMNXqmYldcjYg6l3JcjCnLWv6wkxteAhgGyZehh/Loilv1JkRE7RIUYVEfAKb6ZQ41DJTAiVCZFJeIGiaKgao15TKeFASKIWwMmNRGvAZ7KtG35HdHfdy+OWZTQZujI7ZjQjF9KLXFKr8LGxZB/o00dYQVOdB2wEMt5KuwBHGyOQhtWcKpAxgGiXJBdUJA2EV3CAvcY0CABX0rfcjUEg5EAaycEyDRTwEmUpksgf+EyqihsjYPjLIHvDY7kqowvHBZLeJCq96BeCpARnFJBUEEjJCyknF1JtqUgawOEJDNSknDGGdWxgoaskAb8zkg7socN81CnHQAY7sq6LG39EkKpOD/JKVRWT04qRaqNki0YF3KMbRndogqBdV1w0OE+QHfXP1KeqBy3Maco1COYEgh2LqFAaqBsk8m/VcSq6NSvrE2jm312LB0DsGwpdUpsa/8AwhQ9AG5OxAo1ECLUlS3xV/rP7pWl0rBItBlYmrLMzLzjC8UJJbMyqHtTuh9qFYFUt1ioPDGI6cNbUcIAG4BG2OzMOB/ocBD3PxYOKcohADWfqhxxivwgHcVh4C2IyUWQAOSXatSVq/hBP8QRQ2AH3Fan1X8xdhAyEB2+aYfzC8gaQMwdTYoyMAdcYKQdY7cEYyyabBIjxQkQHM1Yfxo3ZN1zcnmUv9NEbtXCpWGzgDr/ACa1AIMq6qVJJFEJXQKYYaANxtUhtggF4Xv1AIqsYbgKY1XhLvspVROY7pX2Q3GY7Noq2QJDfqEG6FcokUfyI6ArA9WQqcIEgJB4+p79x22cA6iiMiDU22pDEshbm00heQKGJSiGlHNXsjUquvVHbwkAUEC2bHs3KBFFEX4Pz1K0XVfcM/6G8fZeGMMWO2pujbSfDDu1YfHFUDEQ2wPa1jVUJLMxLbYCCMYFWrApAGSk8AAGRhrIZlO5JW88iQkqih2ehlXVR0w9kRAMYfRn279bwPeNqFs+rqKT2FYgVFLSLOFeslhJawvlSeF5GknjGHyAziUgn/jRjZU/q+5IVrOSOL9AxIs6EfGZgSFSNWbr2W1BRWXUmlGLMXNZ8PWmJ9QasHAzORdE+wUKynZY01IBFE4Vs4UU4mutH+RwgLTFpDI2EPVhZNOkzFzZ82SZZU/BWfUBlZiC4gH6AlpGcEjFe7zgXrBH/ipQKQFXXAmzYxPFwKNdTqFvBLZrPhxpqOofv0ogHrGFZbd3UgBUYFRZKlaLqbOCdf8AdfhiR848TEhhEqO2pdP6BdgNSSr1bOY1rF8dGU7pCkSAR/LBdnKOI/F8eVINHSwAp1CjbE+nBKejGQr/ABKkHIjupx2Kjpp1AwpriOXFARrt0xQgi2VABqoUrs7up/iHFWSdheSCWychljlYoCpHcVPZRkkY2IxwAaDtKV4Y5CQxdZYo2dfC8SZ0PkSNv+gGIsQFquqA46u7ksytEQclmj1pYwTi2rXli6XUmsQX9Y6rnGXClE4kl+oMY2JJih4SI3HWLhuBSHAGOpQa4mTl6OsXiIr/ALFbJoHaNgMb6CLY9z8EL7lQAwOSLuwygF1wPpwuuykhKOaFbYNVAZciuQQyslg8xdu6sxD2ysg6rLdsUjCfW0L6BHaL1R+UWEZfi6Moty4bFqSgJFI9Cl0cYvveRQRRzGZQDJxdWVtDJKSAuEAdyge4WolVKEDFJ1K4DFH/ADod1jUt9ZAD1gP+zRJ9IUN8QsjGxV2p/wA4Cp7jgnuBAO5JoGoKTCTo5NFnCb8XZylOrIcBSwcMi1RN0dYwfYMACMBA5i3teF/fgN/JOAVuD0xuLs7rfJOsTjQsYtshFxkYQTQEjLxVdlZQCBqbGBhyiovbDqFwSmP6JA3ckZHYU39MJImJVj1YhozMU91ZDisitYaRCCCSXjIVAdSCnFBO4J9VLA2TV2OtZwWbGD1cESPGEpEhUG5DGhoBk/NgCjADQubNiRwfhtjTKWSxhByMo645HKsVeBv7O4YkiRkcCmAyRHcBigKxUszllCpD4iFQTEqo3sSGOWCReos4bN4qm86MVgeYz0QA1t0hgxo7MzUI6qiVAeg5LDAL9lD9JEaWSx8huWInJxlaM9Uj7hauBibBxxt9EdGsEDn4AVIxnDUBsVo5OTJSrH4qa3kIRLs+1nARROIPttZHEHtRCBhZsYzbH1JBHUP9FJQxof8A4p0og6uwxoztYZfzF5IwkAxFDcNgHpblEKFoiSTXLJ7hOw6I+4Ymv1KlcaQEULKgEcAGRxxqoON6txmHNVWx2Qrrqt3YIaz3uMygClcM2pSypsov8gkY/p1XWjQANLbXhFvtm1dxiQBT+yVkK1ZMf/MzWfzTpZlfojIfuLbsQJ0CfxMkipxWJUEUQQVKkoBnBQKxxqvLCMQHbY8jSx2dlalR9tcRv8iWyAZT0BYfLkl8qTx1KuHViY/hYKAtkCqIdy5AABNatJ+dDHfa7DaisSVVBBBLvg61YecyWm+RkNwrbk5OgReBnVDiMSu2d+gAlKx0IIJBKp1ZD0H+qQ7ImpYGSwoBKVg/xgaxRKKFDMkZvbAWDA4x6Nizs3KDLmtHpT7n5hR1jsayMMbGBtbp54w2oVJACVKtXVILUWKJxGLAcQBj1otegJoBVNEPaC1NFlIbpYqnVewQdSTSOdFCl42YWkgNAYAGGF6+v5JgdS0TVs4gYH6161n5j7ix/NmXZjqDoeAK9kuPW8RFItSitwBxF6im+s39BmaiFMjJGAFL0ooUx9mjoWoSgSKZBuYiVfYt+iKBIHJ4yoVGOGhIYFw4thqpLYgRgWO62acbdyVZGZRkCTLVhS3RozvbIo/tQLJx6wlaOyMpBOEu7WA0jHXCBXIljlmbP2dTrgo/W0BsK/sdgFYnGiS7C+gIxSVYESgSMGKxsfjl0ADhi3GVKAXGZ/Hew3uLKnQGliTUly6765IVIvIvFaef9JlACi1KA+osEFkA/lh9nJZJEj4SLzejqSdeAJq3OFqxVqQhpH0OEBq2dVBGMxLDY6lgMZExKWznQxIlqSiQhPMmMk7rdo6AMshjoKJC9B2QdpU+3K5s6xmIQ2QzVZVvmAEVSAMoOdUnCpP0jXAqm8kUHmagJWBynDy8LlzSrGq+ysyE3hkGuDgs3RDAt74w2O2UPoC7dFsWCgbQyKS/6Sy7FtJFxZmTiGT9ePMB+ZqEa9M8h14/4J4/rPJIiBz4nkNMikkqByKMKd82sVgbVbxBKTs3pJ3AoA9mOwNRM7E/qT2hXcLm7LANV1WBK9i/kmWhldBJG2ADAu10xINAq0bKTBI4OpBQ/dApvGFLeGz3PKmYIAiexswHrFib+AajIStcjYj6QpHVACnFUmwxUAmvhoujk3jlDagp66lQytSipAKeBXHqIyD0yL8CyFLoMzSGxf8ASNHjOwbkMixNuJZjLLs0EjUVIKG8CBDjgKLz70+b5Toyokk9oTnhs2jO8iNPUeQxmNdcEaKPVCdeJMKNB2BBY8SwqPWwQbgW9HgdSDtlPW+b+tjZv7Kk1sWOyrk0q/wUAIbBJLd7ZpCmO5B9Y2CvvnkeQZpNiVKfG/Q0WidnGMRZtgbxwAhfB4u8RYrEI11VKBwI11njeOsTtIwYk0qrt11BW1AZQCSoq7OtEE7Eahl0bFHwiSCEU+KA9Vw5MS9qjAwP6xMzA4YQwUksCdB+QDbZQPrkyrGBUSI59iGj/i36A7NG7ONsarNtYYk+SKiJL/6THJAhkCBVEarW2uFJHUAKD8MTf2FqRgxNliBDGxvBDLGfRSU+hASSrkoaw/q/SyCsSvrO7WLLq9BZRoQcjZjhi2UbetagxDaxQ+ZIgRAcjCO1uhdGAZncHXI5xGwySYAWsZZgSzGJxqupI0Dp61ixUQcdiSuq21YNvggk3tJAz9BVdjwxHoLKFBBVgbGMyn1CIyGzPPHGKIcAC2cP7B/GeVhJgiQkgxqEbXJK2LEewOLJt6ZoVrJQG1djDf8ABGdTTO79XIfJWNqM0+gIWMHW3lETj8y6F9QfLiMqgCOEoQx4QaplUs0FMLEYBwjNz8xUCKGLHY3ikr3GP6DA4Sy/7xMcYO3w0EAwopAIq8Eejhg5VvqrteK9EphjYA243QEmIPWsjFxyM70DL4skpCrEsYQDHWl2QKLvAMALYwKDqAr3GFKCADQOOpaiqtYswmlJwliTcjkqcQDSiHijFAuScMCl98CL8wnXH4OBKFK5O2SuPjL5LGMoIwSuJKRrtIxf1VSy8yVi/RH/AMg7L4ksr7BPyCi5xS2iKCwwoAtEx78Ekbp6mio6f+TmRr+YAyMhujfot4PzjD4rt8LONhXT0g/401JYlVSMvkUtfSPXjaa1gHBjjuSEV1PIIRkCWbBWRgOyOW9UBZTWOhdLjhNjoOmNpQIQjTv6xu7KEYHmG0IILF/oKA4d9uAuBWebD/qE0deH4MEkUCDyNlX7I92R/qM3lxKGhg8j9ohkS0fZxVEhkJoHShj+wNqT3GcqCBKzuDrAjFSWkAjQIkSjQU5o0HkJYBSXRRcqMVDJESQMU68xteFdk/I7ReTG7NqriRbw2nsA5kPtItqwzwknjlkilOxIUxyENoQCONGxKUWcE4QLsGQL0jZhsGJoYzq4ABQA8VTVYCQxw+uSEngQN04QscdJEBpjmskkNgL7ot5ZVgsSagZEizcyRlD6YGvmHg5EtWxA3bCtN1oyosbkil1Ah3O7qwt/IaJbPjz/ALdbyVEaWIVZrJ0F0HVwMMpY6mLVtUMgAq5i2hAFlQckikDbBEA9y8xZQqg7gqwBRjq/r3HsqMovWwLbaIpCgERRpMLxpFLkYrbcL/NRFEUU4kZY9/jISND9MkZvYKhmYLg8UNJ7KK9GYkRgZ/6A6g1kggRQRsW+WUesMwWSgxFbC/pzYirksCxArrZkMvrqu3KNatav/nDbIcAZgAfyMLEhACLBmZCdF3LWYo2qyqXzKCnUKoXGQDp12HQgiOeSBE6tjyxOBtCAUIxUjVtlYF+lo3/kA7qpwBpfrxakbLNIAFy+DC5GKAwJAjJ+uobJA0ZpQsh6Wexwgj3zcNWqxqwIwRmEkYAKsGd0sIm90YoWAtkS+Za/xDDUEZHGo9sk6uC+5C8YsYF1O+OCzbYX/wCO8T3+spX6y2OQv0o1DoPUJBYlaIVw1ZsrMAoQubw1wYw/Pop2+7etAqTbYHDAUiAnCQT1XDOQoARtsDBgCY5BXZC7dUfCMiNkglzdZFKBxpZQzgR6lpSXSNJZCrRXCQWAokF5DGTW7SWSl1krBWJEEJdTJIxwsAAMQrRYAFmwiwVZTpYZidiwEtmmrmT+68RaQDI5bFYSPYlH22xaiJOWppisorriRmGUAvE9/v6mO9YmEt5/tpp/I9ZoV2Ajr4M214XQfQOjndcZjepiEd44r4zI8YGHUjXIkABuOtxgUDa1OhpmOxsLJ/kAf1Md1KiNaU5HLXMl8thII8RQP4xAA4wMj8VP8Kx7RLk2Cv8AaqbHJSNcjXSiHFuCG8dHbbINgdJKKr7VVgpxtTLPXE/1HyWiAQJN/wDzQqu3qBiOPh3Faq6hI9wHIFsQ72WDH7htzWKNF7sH+a39K+thvKZ5TFiqAKWMKvc1aRicRKF4CSDlF8ZCpsRoScZEXojZo1a1H6+p6h0yh/2b19TE4AsF2BvCyP8ATGGBGRRmm32uwp2vgOAai8v+yemms/Mb2xV1HS6twVeBbHJf9Q8U+o8WS27HLr6o6k1krbUEBtbBYL0kg/xV6agw2xHVOYWVBxB7dlVgwxHv67QxAljIJGOAeskmeP4SBTN5TeGI6aJXJX2sqBaJ63moU9lAUBQCQdWKgMStObIWn/kyqvsAS547BU2M3n+M/qniOD/KOU0URksg5KxZwUDArtgCqbYxj+RWQk6iViBivYALK/8AR2A6kgYU0yEKGERvAxSyY6bY42wOyyqTGKWxwB9VLZFbEsVYKaYnnP76QAeUzXV7kgsiAbC9zQJpOr4kY6Xj8KBAIY/VAcLBumokjJC7ZPFKw9kQAUojuhkz0QqjRhYRQMZPmSNIpBBevbGS7Y+TCUGxeQ+VCkHjx7R+rhaXZgv947FlCFeqFx2UUAh5TOBRXKAFFf7JRfYtkpxZpXn/AChdXYey+HFVNIviQ6p46nRQQXv+Un5xxjVCwoZOjydxCSgBChcZQynEUKpJ3a8cb8LWB0szcMUYVdsjBLbFoxewMgjzYuCcL6i8aQuMRih4OAEpygSiZqAMAOBbckSn/DzP+yxRMspWmAAGzTRqjbqrrwMFvhEcYs4JKNB33HQAX9Wd2PNf6ylBBy6GBXX61aYTYNfssKbmTxvJ8uQmaONIU/NXG/M1blpEhHs6sxFaMFDFYYxGGx304VlhWxi0wNvMzNoEiABZvL/YRPJ4/wDpzlkLhb4xoAW0kaxPah0JAOo+NpGoLBZj8yR/W8gIYbHd5DSkhCBjKOY9DmbaoCXJmABZTiEoRlUARuN6x02tsU6Yw3XoiUiisUYxUAxiqYsiA9UhsklIOipHdlpw7K58fwZGd3ZgWPTu7DbBGxH6FIgXLGwBbF1CmgSQCGOA0OLIT/FGu71UnYramg7FaIY7C8mcxXjt458jxcjd2dwVcFirNqF6jRsAcFXtnG9cGPQW0b8zGSW/08TklfG8efxfVtAxz8weF/INfnF+AhbeJZx/12c+xMTKm5iiAYvhZALZnVVAVfaqcjasQE/xt06pca9VrhOfoPXd/wDAvmMZNciKk0QbBVWivmFV1N0GG2fo7Cs9SawI3CDSZa1ZPjCXohglgbCAc0sa40/5j84WgCuZUWYf0W0xJkdAqsKfhi2AJCn+0BFnP7NpQNgfyNUK6SqqCLRlBCudqZlboV/HfyXWJR4SQsYgilSRkkW/stWe603tF6hmZZEHR7PShgEIBbx/1c0sZh9Q91gZ65HKVBU0CTQNE48BB3QOEYZ+qSpSgEOaaGxZC8NxEqrE1QJZH/M0gaibdWIDBZBAgpyr9HarAQKsUbxVANYxAPr+3KzdBeyle5TdColPZ3cNQegRsUVjxF/PgJsYS4ukkKHrUWOE6tkkG3uusbCnQJGaErqZABvYwteMTRwB6s2KrOg1hDWLayKIPMb2rN1UW8Er/q06ldrItzdXJlENebNYY9IzWM0Ailc0H0xfWGM7q5snfOV112HFiIGx/Mk2C6kAApE4po9EtcZwZbBfl4z3jkkXntGoLWjVik71htfuxu8dqagtyrQT/BAwMxwX0YV/vAhYXhRl6QSuBwT0mjZCF22ZUCkYxK0MJ2GfBjLsDQiPWJSzm4oLi01AyEDmNA++whscZgp7jpeFGAxWo9U22EWO6spsrGCLx1AF5B4jeSxmnLBgbVmUnHtKpg+KDhrLK5GEiUudtBeNLfxb+j78TUGjY2vG5hdcVRhitSStN9kI+A+PIGJWEgKdnQMbDxXjq4OKa+xyBDbWW7gCk5LGpqjUaCgpZRlKnMLANYqlsLHv9ZXDHUltqJP9YsYL7FgbvE7zKsDACxsrV4SMb/OFhigHp/K72kKijldv/wCHGpBxSQcMik86c4D0G8UHXrA/CpUKM/Izthcv3Bb2xJ2z+RNj1JLBgpJxJFHS5ViNSlEYy7LWQwljQchXIxiVvEaxxnxGL1cYT9Md/wDk2BkDUccqDwD6RX9Bxq1ZG5jJUu4JtW7eRn+8JH3AvqLAo0b5jCwAOrQMnkKHrPHZZCxK3Zohhiqp+MmMhPAQTzAtrirbACQ04GEkYnzha7xWJ4VVNwDM3vz9dlFyfxFjuCgLwgP9IAFAQqce0tlgb9LdtheXfSxtc8dDO2mShQoiQx2KxEI7jUxIw32gWQsSGcfzAWhQUKLyNS42FDTEtWFOV26QpBtfUY7q51VLGJKqqc1J7iWDkvKvhz1AvGQP0ug+AeOv0eTIYY2dPDcPGJMY0woHWrYaVm7PwK8gA1Ck/wA2EbEAeqLxQrrsrFTzKUZIw1FJbWMA9qxQVHA9VQpj3hu1JXmOyngSwepIq3sQW6RYbBZ+pnlSykoIVa/pAPRsPgoAE46gOXAe+FVIGSGYuiLFEF4osAYVvoYMeYUAvJZtByOMuASVYtripr8tSaKqAtAKyCsU0tH7eUBZIVGBJbTutHUNm41BKy7KNXctWd/uP/OeRLM06fkDeaj6ocMKVkAU7chclEBfgkQooAUkIDiSFOYnkFeE22L9GpIvisVsDlXhIHMLWaxAUe8cFm2ETkCinDjqCQFFr9XR8YJZA6VJwOCptZQwoSOTzBoBb72PUIUzhzdQuoK/2HJ1UY6g/Nf8QqCMWP3L4bDcs1kZbP4tRmfYlVMSMoAJNClK1jMHPJogaIA2oBnZgFxG/wCpZregVIF5/wDhYg4DwVKKIOX/AGquG4bRRbbFgAoXTmUDjOpXVShVuTbMygyQ9DYLVRS02UyczSyMoAgGRtIzfhuTYZNI2vHfZiQzEg0H+2pBY0Fv6VpKC0O5uDWH7w+yVl6nNsDcsSjliwfiyWaZ0UUrMoMa1IDwgOho5VdwrpjHVSMH/tbG8Uf2IlsACb1carr9zcJ65K6/9JY9FD4h2+EuGrDf9ulqCHO62Yw4XBf3K3HqABYKX8Mh1Y0Kb+RBAFRFCSJCFW6KW4IdVsBnW9CJONeBkPRrRx0IFF5Sq65G1/RWpJFDpZWWjjkpzFQ0LRDY3IjVrjaRvyAQAhaNAXjTIzFQrrGKAfb43kaNriSA1jtahQG+Zt2hMzLi9Ha5YjIDEOyoGJV12YMCG4cBtQv/AMIE+j+ZOEepGR7GwWW/ij+sqm9TLpWBl4QTyy7krWUCLGqy2WZArWtsP51zoQFqLBQQD+bR0xYk1R9fZRW+O9/A4YEMFW+aOHABAQgY5J+oSfpBBvL2AAPLOIEFsK/Qm24pIq+gg/VBDAXqTgYhtc/OiTiEggSMTrrhCqnIJXJYMDYyRgOFlQAlUJcEglwthY74Y4wPlutBe3ZJoYX24dV/pkZTasNKtjeKTfbKUQXQKCpJIrFUr0AWLBBANxn3NlKFgsPgFVx13AGRIDWSP6lQs+l4r2puMLZGIosjJTfMUboQOkVmjD4C/wAKyammZdgdbIejZx2DOFzWgRkRZgdu7HZDZFzSFpFRdtKxnRaKv1dcQFPg70NwYg6cuzS6qwrFj5QCalatF9sdg5sMzDmR2zEt26Oxf+DRF2rDAaofmVawf6CxKASWLkteA2LB2BGAEDJWqgAOVkZZjRay5tT2j5Elaou5egKuqQBx1I1A6RV5Za8oXeb3jUFs0GUaLbCsjUBSZFmQMVyWI72IvM/20/4TwLHPsySHT+CP/REzK51Bs1kjBSNdthmuvMMjKSAke7Y5N6gxKyZ/HBNtxeX1ph/EG7DZuZKGV8ICh1JxYVCnKonCveFLxFXXn081Ao48m5pSWxJNDZeUObby/ImgkQxLI5W2VzRdYR+tnHkcGgHu8oVjrtWo0CnFXWs1LNhY0FzQFaOuuCUfAfptpQPUPZN5/8QALRAAAgICAgEEAgMAAQQDAAAAAAERIRAxAkFRICIygQMSYXGRMAQjM0ITUqH/2gAIAQEACT8AclR6Wv2fQhVJ1YrETQraE7VCkQp5w4IfPk+uhY1i5xv0ujkOYHGKwtM5KVtGvQqgXtOOtHBwcYTHMrFIVDmehCLbEePRsfZyFC79HgVnzOzyIRyoQrg2hUzSFR5wqzcYeXJxmRQWKEaWUIbl00bNm8aFJZySgdtbPjBoQ6KU7FQhejTHMiliiy8PQztY3m/Xof0JSned+rRqR3h1iqwzeHc4d4ZrNtnKEWJWsRQrwq9CNGjZtGpN+S5OWFWNeiJnNQLRuCIIoiJER6tYfo1jl1hY85rNYQ5IaexqtY77FGEhX6XnZqcP0b9G8XB2sbgeHWHvPQ8PXWHJqTvGsPo1na3nWE21iiB0KOI6FKaspCoQu/Q9YfoWzRrFys7y80LWdvHnFz6XeORabxvKrCKXp10cUnywpZ3pCt6WNZcmzclZ3GORedSI0IVDGOsUpHWFOPA6OvQojG0cRRWEfIexe2S7HZzlivCtiof0PGsOEs8Z5N0iOXNejfkU48+jcCtG4GfE8mznc6FCKZbEKsaHhY0L/g7Nj0soUP06QoSKLOMsVdYpDnk8cdDPo4x+Tn8RzO2aNj0IRtP1cRQ/RqTyI3nnCGmUh0L0dZeEbk8lzh3i4N+B+7wKiDiKZwoj0fkS4kNHKF4HIseTat/wcv2fFQLYscXlb9CxuB2WQcRV4KsajzizTE4Kj1bxcodQLO0xbw6RZxuLebZRryKUPZ+SEiI8lMtM0JpIqBwKcMU8lo/83N3/AAj7Eawso85Wdit4Uo/w5wkcny4yXxOxWdemoNYpxQqjCw9l2XeO86NI0KzUjrpG3s5fo1pjbUUzWFaFjropG/B1v+Bx+Lh/7eWb9G4wijR2b/avSqxodG/A/wBa2L2ijicdDs0OhihCuRzyYrxx9x4N51J5FjjLNQagVHR10L3CFXRvsb48E5ONJChdHEcjjiaOxQvArPd/1P5mlC6RuJ5/2bPs1ixVjlB9nToVzs02PKF7lhUbK4t2z4ChCHC9GxTyY5aFeNxh9CxsVScbyh9Gux14HDHRo0KF5NdGloUC0rHXSNs1hWcP75eDl/8AJ+ThSbNtjk7y5QjZyg/3HFNl2fYqH/ZtocyaNHGvJ8Z2NSOy2yh60cZOsOeT9Gy1FiiqONH+YXZsvk9lHWhe6BxI6HR8RSzfg4xxw1KVjUltlRpDUnCu3j5M+fNWzzZodMQpkdMex0OfAr7eFcjhN4Rpj6OkaFLeONHbOc8hyxSx/wBHKTjRQ1A/bOFA4ytI+IzRqcbOtmoHtG8VBxk4e6R15Gv16NctM532ORSzl7mOWcEKEujSOH/b75YVHKhyxyKF0clKOUqD4oUDtscqR10M1jwUKUcN4a/RC9r0TZsdjrovLlGscbwtDg0lYoQ96woUi9sj2f8AscrR8YpGxnxYk30KHOzl8dj9snxgm8O2O+i2bHA/ahL9X2bHZpjFLxrCqBUaQzt0M1jwMVPRx+zkcvbJpbHfk359bos6HDWFbVZ6OjQqmi1h2aaoYy0jmcjlMjs+I7WzpYls1l6H/RtY5f1ijfI1jlA54mmOpHvQ7QsMtDo5WcrbHDPjIvsT/vCkQ/RsVDGfRuBOhwjlHFdH7U40OR2OyUXW8cOXKN8oxYqJlmjsX9tCao2cZFY7z/grOMImJoctuinjSHpCs0yztnyeHji+XJoZedHeiYypzxKHvC3omTbPGFb7KSJ/Sfifh48fDjFIf6/ro4tQcYUCaR+Pim9vsdGhuj8i5Hxx9YqBS8ppmxzyYr7Ns42KYJk2dFONC10UmS+LH2TCOhCOKlq2M0NyfklroVY66xoqMO1jS7NTRfouVjRMdsmONDi9CP8ATjIoSUKBftxexQ4iMdGvBx+RxduXnxrCNomzlZvyUuKpif7cnQjZtY3i5xuNFFvyXIilhZpHE4uW7ymcbZwl8kL0Om7NCw89I42jj7uTF9m2K8KGOao400K2LQvcaRo0LYhOkcbizhtbFn/Tn/2E55nx4qOObfeEKZxpCNj/AGYhDoWxCN4qDQtis+Qvd0bFCWEaG4YjWEKZOlioNLQtPZ9GxCLbOXQrRUZ40i7wjb2L3ilihDl4l8O4OT/T8i7FWKFYqNChs0zRcmxQptnIUGm6HWe1hGpNCuTjZ2I1GHLN+BFI1i8REHOGtIS/ZbZs1iJLZDZbaF7iLVlnQsQ3Ns1jjcGikaw55CTlimDREGjiKDioRELR0JftBvpkfsxJvscNdDnk3REkESNWqWFi+R2KxKRIcStof7KBKWQP6EtkXhp4Y4qhpOKIsi2P2kfqUhwOeRtngcQRBrFI4FGxKYEtHKK2j3JdiViRy27QrnDog4qEK0cv14nKvBFIh1ZtdDsvkJTJxnlOHRCg5SlpYdDSXkX2KLyoWYhIpESWzcjtj9pBodJDvoalESOWOpEjWEPSzSw/oShCSRs8ChPOjcmy2dj2OiP4IljUH4/bFHGOLZyg+JoganEUUsag1hiQkkbTHL7NenYzyMYyxj1o5WO+h+9jlyfY66OUQcpRVXnQhx4Ns2OGOfJ0q9NKS5GcqexyokUcE6KOUnFShqkOGloddirDH2bNj2jRrDrHkcQxnRza/V2bjG8bw5vDgddjGVxHt0fJmpxorix+01GLZtHmh2fIprDrs6ObXDhtYoo03WHHAcl9MdPSGOno0tkvwhtOB2W8cqkeH9jLUY0OzZV4sqdD6vCxMYpyOH3iSSYNDcCiB6xVjaOVY1BpDN9mj7NCc9GxS2qKbHWFEDqSXwgeWchtjlknFNQbxImTEjFL7JSesTrGspm5FK8H0PWxe6MOi5N4THBJxF7YFCizleNYdk3oeNlmxUWNT4F+yYo8FSKUjZcdCvscIcrouzc55Nzsck2TAojeN4VCHDW2TEktCWVKgsd9IUrwKFJVjtZ2l6mJ4XRaQmoWhSj/AAu8Kky0cpxrGhUaHTeUdK/Vs3jlRagnRZI3PgTN4UMkVSIUDyqFWHeFWFZ3jY7xyKXk3OFEGoP8FKiZGa8iFaFU5tFVrGjSPrHkVGkaF1j/AA2OxxYtMWKQuhXAoONs6woELvWNiw8aO0aRoVTlRGLfqrKroUyrOM/iezSwiuM2Kpyqw8bWVOGdIqEbN43ivQqjFybbsvlEm1hwsKmPQr9C9L7GOBFYdnKebEWpKgpjRxvoSloScoSIgrk1CZ+T9+bdtmpxo0XONm8MUlDHocUKkUbOmcvetrKqMagteBX0Jft4IS7GnWOVFots0It43BvKkqxihI1jwWoI/YU/kw+xKZIbGJIj9oNoiGNUaI2RBop4YjeNN4StisQoRpIVmhV0PsXvdDhjvOsP+znHg90rZC4xo+JED+hJKSFxwvT2JSLsQ6xsW1hm8O59DsiYF1Y6OXu8ESnhWb9CkVs0edFY5YfWNiKOmIcDljNRnbHvQpQ1aw5SOMfyOpNPWNoWHSNFM6OXesLZysUirGh4Zuc00KKH0P2jpHLvDxtlo0ax2M0OWsaFRyuBSxG2eRmpKxo3A6OER2Wh0P8ArDoUI0j6EPPgdDodo3ln3jXedGjeLgpsrDrDcSaHvL0f4UO1jlLH2bezZrvD6Nd4+IrWdHij8b9m2ORDNFI0WUKUKzcjvL1jlbGbNyd7NYQpkpjo3jo5H1ijUD6w4bHImknhS2KxWxWcbOIzlZcl2O2ct5QpPtYd94VdD3o4w+VsX9YkcEwtmjfR9s5OR2bbN4Rxt4djlnk7ZypvGhTIoNxQzkLsUKSf1GLFUaNmxaFU5Vo4pMSk+RxsQ4HMmpNG+jcG+jjMig+Q9sZqTo+K+OHN6Jxro7yqfRTJmRXnZx/o3GGeTR9GjjHIsXQ8Oj5GpFhCNvG8KBUx4VvY7SHbNilmzU40hSbFq0hRygsVjrDoc82M4nKcIk+IrHcHEX9Y3Isqujjop+hTeinIjZ2MdCrGpLl4fuFsot9G2O8fFPCORRTKSQ5LY4ZrCoUsqdCspm2MftOPt8nJQWpo0IdisUchbNisVoWFFivCoVGhW0U8bFQpaZSk5Tjo7HUGoOUJjwi2+sbgRs7wxXJ3so6KFUWOU0bOUeTo1I7Njsc40sOjTZ+RqbKXE6wtY42hDhHOsoriKBCoWPA4fod4mMTBxmUKikOihybQyiP2imdG/Qpc7NyQ2+ikJz4PyvjC+KEm2tmjl9ZnexDvySWjRwmRWzkcnHHQ/wBY7HLNjn0uZXouOhPZqRDXHHIfWX3sWh3hM5aUtnOaE9ehZsVo3BseGrFc4t4SRElkUcrfYl/HI2i0aJOiVRyjjx2xyv8A9Jh5UijEWazcmjeNlnFSzsiBWbw+hJ1s2akpMnY5jeGKxnFqO/S6x+VceRzn8kWzxjj+ymxPi+xkJjgQ1WHDGcG+LezjHHzml5NDnj3h12Kx0cGkhjLZ2hyplDorDpCsicLHWzycqyzjKOO9m8fbHKOVPZtDjyPWF6Ucvf4HFF0O+h2zfgWGKvOFZuC12K/BxS49nxGbEMfsNnKEh6P8OKg2x6NmzeOVrQ/RbY4RoVSPGzwObo4mhjsQzs33hu8s1jR2cjcUW/AohD/ocMUoY+6OP9ZqhwhX5Lkr+DjEbedM7xNk2bNH+mjZsf8AZsZs2M0fWfI6m8IdLFig435xvHRos4xhGx3m3jnHJaQ7iDsUlHxG4HXWFYp8lLobmKzTNChLHHGhTIoFJSHRysUlclsrgnZTROHRsuijfkdTTOPuWHoQ66NRjYxRGEfjd9mzjIoSNLCr0beG1zg+UUzcG2aNSO+TPyftSnCF/ZyliuDfR0K5OV5RwaXnHBsriaNHxHWKZp6KZf8AJ3rKFZsdI8iucPH0dGzlmhTyHXgUjjydbxXEYjQ5kc4WtsuVQ5fQ4FS0L9ufPS8Jje7FYtjOy/RpM1ikkL3DkSaHC7PhxFQ4TH7TRo+jfkdoVjxbg3iZFYvS86NlQcKfY5555XikMUeWKuxCx8RbLOUcez4LfIcriOpNdCsY5cGxyymKjWNrbOU+UcYT7HL7x2cpbEOkaFWdGxQaHLNL0LF5fWdY+TOV9irwK2OzWXjWFhzJodJHdI5frwbVChLFqdHKM/KMclI5XkVHKEcZSK5t2IUyhbH7jRZrHR8caeN4Q9mo9CoY8WPY5Ro5QhS0KPyTGOVeDQx2d+hCGXjs0OeLmUX4wxw0LCqB9Dvwc2pOf7cBFpHGOPYt7WOVHaHLHeFjQ8WxDrKGbHawqWOJvDOUoQzjHkXu7N9ic5YvTQihDK/amW1rkKvIuzaehGjs5ZtGhUI3OF9Cf8njDFeNMdPKlsrOhY3lj7GbxeFQjeFfgQq9Osv0OElJxjjEI2L0ae8uXGNYQjZsUPtisVHWXfgufVUCs69H+Y0U5rDHQsrKvyKxWPO8KhVi8Ooscfi4fDj/APZnGIVLDtjwsW30dngfq2xWjYrGbNmxyI45XpuTQ/W+vWoeUL1aNn/i43yK48VHBYRstzoXp0hFGsq0IVihvPZaypjHZrOhUcay8+f+BWKIFZGOOdm0U51hkSNLyxe1DiiKHGL5CuTeHWVjQrwvcK8RjjnZxmDbdoUjHJxo4DOKEo7Fpehm5wiJxoV4ViucPEbs2bNiP8w+zZyvseHiP4N42OhwmOVAvvLFedlMeI/Rbz9io76HH8jksiBIcI+yINQRJvDqTWErGLr07NyPDsZv0bHZ16dD1mrOUDlYdRhjFRp7NDNjO8ofZ8V6EMY76Hs4yoKxvDqSC/JSw+h+hmzR9D/s3h0Wby8KhUeLHvGjRyGPG8rNopdFJmlhyjZpjqaLcm8aY5nLrFmxxhDubH2OjjY8IeLRSkqxy8vqyhjs2fYxl+SlBY6HQ68HkZ5LQ5RodDF940PbHj6LqzpYspSOV0bNmux0XQ5o+iZORKNjs2NyKmxS/wDgds0Kj7wtn2O4HYzkjfkbmTY2ktlwi0VU0c6HL8myZRKvZMEx0WjUaNmioPo6wsa7O1jRsdjg84c40kLolMTkmsTJMkwd9DZofoe0aRMCqcLLlwbJy4GTI4JgT9xxf6Ps5e1EtEyKmTEl4U4ePlhYVjFUGkhwxy8bG5KxSFQqjCroTbYn+0SxUSmLLJb9G49CHcn/xAAmEQEAAgICAwACAwADAQAAAAABABECIRIxEEFRAyJhcYEjMkKh/9oACAECAQE/APe5XuYzPgOPFvW4INsyLdSkIBoVlOKRzvJaljlO+4UM2teoaaWiXSk97JXuEzMbOLeoIYozFhVXMnHKgjmWUeHfjRUtWGmri0zvdy6lrLgxSXW4qgzJBK9E26I9z3NT9ojOpXu5aEux8OKVfjHNBITijZHVwGrnT9jN0ERnUAHwFevFL1Bp6lhEnFagVogAlwT5uB7muq3MitPg1cqGNHUJxuZGFnEqOHsJx4m4Zd1MruKtD1BIE117iVp8UfYS24nUquoTQ3DL1BZj/cHdzluGUWnXcXJRYLv5ENtwr7TBRlXMLxtJbczyPwhjX7Tmu5b3FHB8cm5i6ixcmlgu4a2wRhxjVS11GiMYGoUwWd+4PvxlbohyriQ1tliXDhXu49UQybn4gL/Jl0TPJyVXcuyLLKSY7aYw3vw3oIOVUTPIzyVi90a+yzQSqgXMkTXcUoKblWSiWDBtUmO3Uyaomlq5sn4jhnirUyccslYrujX2XjZUoBb3Pw/iz/NnWJPzZH/XHonoWB3Lsj9Jd2VCKzWp1PxnHLFWpmU8T/ZeaV6jxOvDoI/sr0y+enT9jQBcK7OoewJXG9zE75O4bLhj9+w4ChtlW/WZG3ErUvPIB6mXEWoKQ4/j/E1k8q3Pqnhv2S8a0bgVjbLb13UdE7FgQ4DrbO36y+6lvVw+wai1UVyaPBiTET1KV/W2JudWpbA/UZXrLU5VhUugyHcv5LdC2TFS2Yn/AKmeV1MnIKahtoNx5W33KWet2xyKohA/W5VdzlWKSwDIdxPnjcrEtYpBRUmvbLyAn/Ii/YGX40x2RAtlhtJ+L8Of5XLgdFsRNVcEDcEfUTuiLC1qAE9wcVb3cMXB5DHjpXcO4tlQO2fJhhlnkhKTTuCHcEfUxv2xE6jyXcu9EyEdzTcIhxxRmWPDER3Ee1mBiJymYZZaKL0SnDQ9zZKsfsFqqmN+2UjqN3+xA5IEf1zr5FuDeole5j+7Lx3O6onFfVE6ZbKsb7rUt6qYmNgscr69QLtWYlDkzKBqGL2QTuI5l3udJRbK033ADVy47SO3cS2YmN7Y5XUx+s/EcMH8nv1MsZwo7mQjAOrh3U1slOPTFsPvjuMT5Oh3LK78L6jghHuHLKypi46K3UxunKAm6uIMrjlA/XlDI3c17ZvonRBK73DL29Rz1Vy8uPVymlWYboq4/jrsiJQQHpJjxGlYMxBFWDjCvbN9Ezdp4ErjKYaGUY5RayuYtU+2Asx5YZUMBXj7muY5Fke0GGJNWXDJxzmb2T2XMVTjeoToJWJctAQjmIlf7MsccC7lgO5Sg1HI0VqMAmhLlpncZlkpifJqXDbUbIFoVEMWYVUeJsdzFRjl+02rUc8qCgmVy1/yMzycjE+Si5QMvVVMS2odIsMB0syoX2RtZjy4pLg3c5NGo3LXyTucYonGC49RvJ32zYUkr1DH/wCRZjXcSWiZUT2vkqmEtfGId1MrmWNTpuXqX3XUI7CpaU0ai2rGAy5i0OpTKtEhbuOCcGOXeLB5URMbqddk63EfcoSEYDXcGXBYWuprjUyxrAbJ21FLqdMSGpuUJDWpTeyVMZm4Xjx+bghuZFupSEAKGVSRztVljlDfcEGbX+IUO3UulCU3Ee4TIws431DIMUZiwqrJlljlVRz2AeO/GiptYae4tOpR7ZdGmWoy2C9RfUtNxtBuZIJXom8tHuO2bGvH7dXEfc6mvstDTOU7mWLjXjHNxEh/JHGlcZsse5xaFZ063HbN6IjOoIPXgKsqM4OXUNJqNDMiGNw7ohUP6gVucsaqtx1pnUEFsleqlaQIVUxwc9Bcz4ORxK1MgHREQmPuu42sXLRk6IP8QJYCVGdRBdMHH/YyupVCzHG2BU/iF3/U19mLbcMm1ZSozIIjqb7eogrTBxrtHwBn1qpiZfjwcj3qPcumW9zI93uVZcrq5bcxLLmVSlCbmyX/ABMUsuPEIvInVNxU9RDXg2ty0YVFNVHGoqlT9g4s2S9dT8aLsuJ+PHCjtYtlS6Zlo7lKCk7oJRdRv2y5yuVLUCfsHF6jOJRuax19nuOSNS9xzHEGHEOmWuX6xo2tsu6mLTZN6bmNK3CvZMnG/wCIzia3KMUCbETuOTbGKVC/xP7Tk3ZLy7mT1cdMFN3MKXcK9zJxv6SjUcEx5aqXZubY8rgc2cv0MHE091ubyv0EacAMS/soCqmODSvg7I1/5l/rT4ouZYJiKm5XLHcrLUOVszzc8rr1EmS2DMSxRCLF5R2EDS3P6g6p8JTPUrHjL2Q4uVMT0TelnvfUx26smOPN4hv7Orti1X8zXSQSZaLWYOK7iUz1P1DW2KrUEriQxcQyJls3HaRAlfrMsTFKbnUPkEuPVrMMsVLmRQaiYuJTLBoiT1LKlqQDKHwjnjjjxx79s5S9Whvqcd0so6l2aNTEG2ZFVqVihTLLQnFYIYupz0fI7ZvHKXP8h4AsJUuzRMQZlYfblMy9eo16dR+BNXLJiXkR1jQwQXUqsYY3qBqpoIDQfYgLj7JlYV3cpmS2T33L7+TISaT+Z13KA3Lp3GJcNTUBo/liGLx9zAN8n1OXqp2wJbc7htmNY4c5S7m/kugn8wyTZFF2Rqimp3bMQpt3DP1UNu4B2+Ho3uLHbLOmKNRV7lEGKLuarTU7i6GP0fF1KlTDDne6DtmWV6HUNQJQwom3GETG5SdRemdIjCLqXqUu5V0RxqceiAeyEGvBKJSdTOXBKqB+q+AeVEzyMDgf7L0QhZG2UGReyZbWmBMUHcMkf7mbLgiVc4rhy9XU0EAmopEou5ZU9TWowhQlzkmSxi2GjUSXUu9TJTEJ21ECY0hcQ+wsWcqym7Zy0amU5KRmTyrRqUX3B469Mshubbt6hhfbMq6ncxtEl1BuXrqM5KeTxUUSoXjG8nZtm6qV1KlzF9x7sl0jU9r5K3478GJMrIlTpuevBHfUuqajtWowtIMxQGyblWiS13HFHCOQXiwRoiYigy/TOtxH3KEh8jAUgy4L41x73MsUxGbyajxujwkNTcrUK6n/xAAiEQADAAMAAgMBAQEBAAAAAAAAAREQITECQRJRYSBxIoH/2gAIAQMBAT8APzDpto8f0qcG288RzgzSG6rjqPwRsadWKK1tk/RMWkPHobqwtDVZzEEiC0LmFzOjR1HCJsWsJ3D8d3F+xFXDokax1D2c/msRZivDYvvL2cLWPGxMqbGuUXBTq/qjIjmHiDSGeiYRrcPRR/4RMWh4nzd9HxSwsJYRreGt6zXhby87yjTY1WcYtFGO8XRJLRzG6PS/hTppsZOXFysbI2cGJWvFsF5WjJwjOnl5LxPH9PcxJjSQxYtF5WoT9sUTNvHtnDm0bbNj9U76H+HHBs/60xRfgn7Zpc6f9MlFvybmvQ8x+3obrhNb4LDZ/wBNChPsg/rC2cODbG0XWxOJnZBvcP1I+N8qfFTaJ9k9jG/RxHjGzneGjWEm2exvY2fG+R8VNlPljZCKbxOn/NSGr1bLYh+LG149wmiwq0z5DaNjZHotWzZ6EtjfFhtJV4RY8f6JL0cE8MW2xT2X0hiZ3bNMcR+jxNaOdJoQ17Ex6NxFnT5Y0xxYdEkl++x4RRtY+X/XDuG/ZainoWh30hJJDQ3XCnyLSs9U3o0yRlKehFvo2XFPRpRj+TH2Z6j3Bpm/SP06+G/ouNU7DyQneCKsPa6NwjN+kfrPEp+mhlqOo64McaLqlciYmNjsGk0I9D1vKrJeskE23Cc0WaJ3FNzRE/ESIsIelS0/RVnk9aE2PhNYXiqxEgkRLCes+1EeXk0xVkg5bmKmuMmWcKSOkooiopRIeJdUWll9WOYbEhOkTIRDx3QtIiLhqzDehKaGomT2RoVhDXCo2ieyFxruP9Js9j0K4uNYnsW10/MOmzxKhtvPo5wfCwe1jqNcEbGq1i7Fa2fH9ExRIfcejqxxD28wSJRaYrNnBczo0dOIibJBCdw/HdGy/Ypoq4dEjRo6h7XTh3FS6PZWJlgze0e+n4JezQx7mzhePHDaE9bE1RikNba6T9PwSfTWOJDoocx5Mez9NTHEyHBGj8OQaftaFw2jpNEpEJnNY0kURpXGnm04PCz02QppCl+RpnvpIWvKNKrCeIJQpq0UvyIM7vC+xnx9m6JKbF9Q0kU6OxH+CsIM7sTx6IzXktEUREL7QsPmsKwrE9w5jRYNN8JHCxnd0b2lipFftHvFcF5bhxlWzWhRIbEh9WhIShO4p7wncbuHYePaxyRYelsbivo+tHbhpwXYNP0LZo23jfSpuCFwR7E76yxdGvoXC7zNm6bsGc6JJkxdVFx9HorrxSNsncdRD6Rz+X6OvCFZv+NpH031HTrG0j9Ommxi28JaPRBR46bZDRTpvhqjPK+iHMay9+Upo1mz2bF3ZTyuoNbOIr5hdf1j0b9CyzbF3ZT8z3LaSP2bOlxtjWxibKd1/VEy5eGJsqF/LkFvb/8AM6OF0xesNEUFh/ZVf5T/ADP3lkU/hD1s68Kjf0V4msJfoj4zHMJ5/wAQ3GKnB6eZj45eKSOnRaxSkGsd0LmX6NZbEhEqIQYsLSIUg1WaLoSS0NSkfSNCvSY0I30hcfuP9JvHBN/xo9m+s//Z";var Xi=["bone","marble","obsidian","amber"],$v={bone:Tf,marble:Cf,obsidian:Rf,amber:If},Jv={bone:{rough:.55,grain:.004,patina:.16,pip:"hollow"},marble:{rough:.3,grain:.0012,patina:.12,pip:"hollow"},obsidian:{rough:.16,grain:8e-4,patina:0,pip:"gold"},amber:{rough:.26,grain:.0015,patina:.1,pip:"hollow"}},bo=s=>[1,3,5].map(t=>parseInt(s.slice(t,t+2),16)/255),Bh=.8,Ff=Object.fromEntries(Xi.map(s=>{let t=Af[s],e=t.faceInner[2];return[s,{surface:$v[s],pipColor:bo(t.pipColor),r:t.pipRadius/e*Bh,o:(e/2-1.25*t.pipRadius)/e*Bh,...Jv[s]}]})),Zv={1:[[0,0]],2:[[1,-1],[-1,1]],3:[[1,-1],[0,0],[-1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]},ai=(s,t,e)=>{let n=Math.min(1,Math.max(0,(e-s)/(t-s)));return n*n*(3-2*n)},Mr=[[0,bo("#f3d488")],[.3,bo("#d9a446")],[.62,bo("#b27523")],[1,bo("#6e4310")]];function Pf(s){for(let t=1;t<Mr.length;t++)if(s<=Mr[t][0]){let[e,n]=Mr[t-1],[i,r]=Mr[t],o=(s-e)/(i-e);return[n[0]+(r[0]-n[0])*o,n[1]+(r[1]-n[1])*o,n[2]+(r[2]-n[2])*o]}return Mr[Mr.length-1][1]}function Lf(s){return new Promise((t,e)=>{let n=new Image;n.onload=()=>t(n),n.onerror=()=>e(new Error("Dice3D : texture "+s+" illisible")),n.src=Ff[s].surface})}var jv=.7;function Df(s,t){let e=s.naturalWidth||s.width,n=s.naturalHeight||s.height;if(!(e>0&&n>0))throw new Error("Dice3D : marque vide");let i=Math.min(e,512),r=Math.max(1,Math.round(n*i/e)),o=document.createElement("canvas");o.width=i,o.height=r;let a=o.getContext("2d",{willReadFrequently:!0});a.drawImage(s,0,0,i,r);let c=a.getImageData(0,0,i,r).data,l=i,h=r,d=-1,u=-1;for(let G=0;G<r;G++)for(let Y=0;Y<i;Y++)c[(G*i+Y)*4+3]>10&&(Y<l&&(l=Y),Y>d&&(d=Y),G<h&&(h=G),G>u&&(u=G));if(d<l)throw new Error("Dice3D : marque enti\xE8rement transparente");let f=e/i,g=n/r,_=l*f,p=h*g,m=(d-l+1)*f,x=(u-h+1)*g,w=t*jv*Bh,v=w/Math.max(m,x),b=m*v,M=x*v,y=document.createElement("canvas");y.width=y.height=t;let A=y.getContext("2d",{willReadFrequently:!0});A.imageSmoothingEnabled=!0,A.imageSmoothingQuality="high",A.drawImage(s,_,p,m,x,(t-b)/2,(t-M)/2,b,M);let k=A.getImageData(0,0,t,t).data,N=document.createElement("canvas");N.width=N.height=t;let F=N.getContext("2d",{willReadFrequently:!0}),U=Math.max(1,t*.014);F.globalAlpha=.4;for(let G=0;G<12;G++){let Y=G/12*Math.PI*2;F.drawImage(y,Math.cos(Y)*U,Math.sin(Y)*U)}let L=F.getImageData(0,0,t,t).data,C=new Float32Array(t*t),B=new Float32Array(t*t),O=new Float32Array(t*t);for(let G=0;G<t*t;G++){let Y=G*4;C[G]=k[Y+3]/255,B[G]=C[G]>0?(k[Y]*.3+k[Y+1]*.59+k[Y+2]*.11)/255:0,O[G]=Math.min(1,L[Y+3]/255)}return{alpha:C,lum:B,halo:O,N:t}}function Uh(s,t,e,n,i=null){let r=Ff[s],o=document.createElement("canvas");o.width=o.height=n;let a=o.getContext("2d",{willReadFrequently:!0}),c=t*.37%1*n,l=t*.61%1*n;for(let b=-1;b<=0;b++)for(let M=-1;M<=0;M++)a.drawImage(e,c+b*n,l+M*n,n,n);let h=a.getImageData(0,0,n,n).data,d=0;for(let b=0;b<n*n;b++)d+=h[b*4]*.3+h[b*4+1]*.59+h[b*4+2]*.11;d/=n*n*255;let u=t===1&&i&&i.N===n?i:null,f=u?[]:Zv[t].map(([b,M])=>[.5+b*r.o,.5+M*r.o]),g=r.r,_=r.pip==="gold",p=new Float32Array(n*n),m=new Uint8ClampedArray(n*n*4),x=new Uint8ClampedArray(n*n*4);for(let b=0;b<n;b++)for(let M=0;M<n;M++){let y=b*n+M,A=y*4,k=(M+.5)/n,N=(b+.5)/n,F=h[A]/255,U=h[A+1]/255,L=h[A+2]/255,C=F*.3+U*.59+L*.11,B=(C-d)*r.grain,O=r.rough+(.5-C)*.06,G=0,Y=Math.min(k,N,1-k,1-N),W=(1-ai(0,.11,Y))*r.patina+(1-ai(0,.2,Math.hypot(Math.min(k,1-k),Math.min(N,1-N))))*r.patina*.6;F*=1-W,U*=1-W,L*=1-W*1.2,O+=W*.4;for(let Z of f){let et=Math.hypot(k-Z[0],N-Z[1])/g;if(!(et>1.3))if(_){et<1&&(B+=.022*(1-ai(.7,1,et))+.006*(1-et*et));let K=1-ai(.93,1,et),xt=Math.min(1,Math.hypot(k-(Z[0]-g*.24),N-(Z[1]-g*.36))/(g*1.45)),tt=Pf(xt),dt=ai(.98,1.05,et)*(1-ai(1.05,1.3,et))*.45;F=F*(1-dt)*(1-K)+tt[0]*K,U=U*(1-dt)*(1-K)+tt[1]*K,L=L*(1-dt)*(1-K)+tt[2]*K,O=O*(1-K)+.32*K,G=Math.max(G,K)}else{et<1&&(B-=.035*(.82*(1-ai(.45,1,et))+.18*(1-et*et)));let K=1-ai(.88,.98,et),xt=ai(.92,1,et)*(1-ai(1,1.25,et))*.2,tt=.85+.3*(1-et)*ai(-.3,.6,(Z[1]-N)/g);F=F*(1-xt)*(1-K)+r.pipColor[0]*tt*K,U=U*(1-xt)*(1-K)+r.pipColor[1]*tt*K,L=L*(1-xt)*(1-K)+r.pipColor[2]*tt*K,O=O*(1-K)+.85*K}}if(u&&(u.halo[y]>0||u.alpha[y]>0)){let Z=u.alpha[y],et=u.lum[y],K=Math.max(0,u.halo[y]-Z);if(_){let xt=Pf(Math.min(1,.1+.8*(1-et))),tt=K*.5;B+=.016*Z,F=F*(1-tt)*(1-Z)+xt[0]*Z,U=U*(1-tt)*(1-Z)+xt[1]*Z,L=L*(1-tt)*(1-Z)+xt[2]*Z,O=O*(1-Z)+.32*Z,G=Math.max(G,Z)}else{let xt=Z*(1-.5*et),tt=1-K*.28;B-=.02*Z+.008*xt,F=F*tt*(1-xt)+r.pipColor[0]*(.9+.4*et)*xt,U=U*tt*(1-xt)+r.pipColor[1]*(.9+.4*et)*xt,L=L*tt*(1-xt)+r.pipColor[2]*(.9+.4*et)*xt,O=O*(1-xt)+.85*xt}}p[y]=B,m[A]=F*255,m[A+1]=U*255,m[A+2]=L*255,m[A+3]=255,x[A]=255,x[A+1]=Math.min(1,Math.max(.04,O))*255,x[A+2]=G*255,x[A+3]=255}let w=new Uint8ClampedArray(n*n*4);for(let b=0;b<n;b++)for(let M=0;M<n;M++){let y=M>0?M-1:M,A=M<n-1?M+1:M,k=b>0?b-1:b,N=b<n-1?b+1:b,F=(p[b*n+A]-p[b*n+y])*n/(A-y),U=(p[N*n+M]-p[k*n+M])*n/(N-k),L=-F,C=U,B=1,O=Math.hypot(L,C,B);L/=O,C/=O,B/=O;let G=(b*n+M)*4;w[G]=(L*.5+.5)*255,w[G+1]=(C*.5+.5)*255,w[G+2]=(B*.5+.5)*255,w[G+3]=255}let v=b=>{let M=document.createElement("canvas");return M.width=M.height=n,M.getContext("2d").putImageData(new ImageData(b,n,n),0,0),M};return{color:v(m),normal:v(w),orm:v(x)}}var Ps=6,Kv=3,Qv=2.6;function tM(s,t){return Math.min(Math.sqrt(s*t/(Kv*Ps)),Math.min(s,t)/Qv)}var us=2.3,eM=4,nM=160,iM=.34,sM=190,Oh=.5,rM=1.09,kl={images:{landscape:"../../assets/0AFEA419-DEFB-4D58-BC3F-2BFD5B90D809.png",portrait:"../../assets/F3892DE1-58B0-4C45-A2B5-8F9E5F0A3D18.png"},imageSizes:{landscape:[1672,941],portrait:[1024,1536]},zones:{landscape:[.15,.215,.85,.785],portrait:[.12,.14,.88,.86]},dieImagePx:62,reducedMotion:"auto",maxPixelRatio:2},zh=[3,4,1,6,2,5],So=new X(0,1,0),Bf=(()=>{let s=[],t=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];for(let e of t)for(let n=0;n<8;n++){let i=[0,0,0,0,0,0,0,0,0];for(let a=0;a<3;a++)i[a*3+e[a]]=n>>a&1?-1:1;if(i[0]*(i[4]*i[8]-i[5]*i[7])-i[1]*(i[3]*i[8]-i[5]*i[6])+i[2]*(i[3]*i[7]-i[4]*i[6])!==1)continue;let o=new Re().set(i[0],i[1],i[2],0,i[3],i[4],i[5],0,i[6],i[7],i[8],0,0,0,0,1);s.push(new Ne().setFromRotationMatrix(o))}return s})();function Nf(s,t,e){let n=new X().fromArray(s),i=new X().fromArray(t),r=Bf.filter(o=>n.clone().applyQuaternion(o).distanceTo(i)<1e-4);return r[Math.floor(e*r.length)%r.length].clone()}var kh=s=>2*Math.acos(Math.min(1,Math.abs(s.w)));function oM(s,t,e){let n=new X().fromArray(s),i=new X().fromArray(t),r=Bf.filter(c=>n.clone().applyQuaternion(c).distanceTo(i)<1e-4),o=Math.min(...r.map(kh)),a=r.filter(c=>kh(c)<o+1e-6);return a[Math.floor(e*a.length)%a.length].clone()}var sn=null,Vh=new Set;function Uf(s){if(!Array.isArray(s)||s.length!==4||s.some(t=>typeof t!="number"||!isFinite(t))||!(s[2]>s[0]&&s[3]>s[1]))throw new Error("Dice3D : zone [x0, y0, x1, y1] attendue (fractions du container, x1 > x0, y1 > y0)");return s.slice()}function aM(s,t){sn&&Of();let e={...kl,...t||{},images:{...kl.images,...t&&t.images||{}},imageSizes:{...kl.imageSizes,...t&&t.imageSizes||{}},zones:{...kl.zones,...t&&t.zones||{}}};return e.background=e.background!==!1,e.background||(e.zone=Uf(e.zone||[0,0,1,1])),sn=cM(s,e),zf}var wo=null;function lM(){if(wo!==null)return wo;try{let t=document.createElement("canvas").getContext("webgl2");if(wo=!!t,t){let e=t.getExtension("WEBGL_lose_context");e&&e.loseContext()}}catch{wo=!1}return wo}function Of(){sn&&(sn.destroy(),sn=null)}function cM(s,t){let e=window.matchMedia?window.matchMedia("(prefers-reduced-motion: reduce)"):null,n=()=>t.reducedMotion==="auto"?!!(e&&e.matches):!!t.reducedMotion,i=!t.background;getComputedStyle(s).position==="static"&&(s.style.position="relative");let r=null;i||(s.style.overflow="hidden",s.style.touchAction="manipulation",r=document.createElement("img"),r.alt="",r.draggable=!1,r.setAttribute("aria-hidden","true"),Object.assign(r.style,{position:"absolute",inset:"0",width:"100%",height:"100%",objectFit:"cover",objectPosition:"50% 50%",userSelect:"none",pointerEvents:"none"}),s.appendChild(r));let o=new _l({antialias:!0,alpha:!0,powerPreference:"high-performance"});o.setClearColor(0,0),o.toneMapping=Qr,o.toneMappingExposure=1,o.outputColorSpace=Qe,o.shadowMap.enabled=!0,o.shadowMap.type=bs;let a=o.domElement;Object.assign(a.style,{position:"absolute",inset:"0",width:"100%",height:"100%",display:"block",touchAction:"manipulation",pointerEvents:"none"}),a.setAttribute("aria-label","Table de jeu : d\xE9s"),s.appendChild(a);let c=new ir,l=new Mn(28,1,.5,400),h=31*Math.PI/180,d=new dr(o);c.environment=hM(d),c.environmentIntensity=.45;let u=new Jr(16775404,5904400,.9);c.add(u);let f=new rr(16774114,3);f.castShadow=!0;let g=Math.min(window.innerWidth,window.innerHeight)>=600;f.shadow.mapSize.set(g?2048:1024,g?2048:1024),f.shadow.radius=g?6:4,f.shadow.bias=-4e-4,f.shadow.normalBias=.02,c.add(f),c.add(f.target);let _=new rr(16757370,.5);_.position.set(9,5,12),c.add(_);let p=new Ze(new Bi(400,400),new qr({color:3803140,opacity:.55,depthWrite:!1}));p.rotation.x=-Math.PI/2,p.receiveShadow=!0,c.add(p);let m=Math.min(window.innerWidth,window.innerHeight)<600?256:512,x=Math.min(8,o.capabilities.getMaxAnisotropy()),w={};for(let S=1;S<=6;S++){let I=Sf(S,m,1337),z=new wn(I.color);z.colorSpace=Qe,z.anisotropy=x;let q=new wn(I.normal);q.anisotropy=x;let nt=new wn(I.rough);w[S]={map:z,normalMap:q,roughnessMap:nt}}let v=new wn(wf(128)),b=new wn(Ef(128));b.colorSpace=Qe;let M=new po(1,1,1,5,.18),y=new po(1,1,1,4,.22),A=new ei(1.45,1.45,1.45),k=new ei(1,1,1),N=new Bi(1,1);N.rotateX(-Math.PI/2);let F=[];for(let S=0;S<Ps;S++){let I=new Zt().setHSL(.1,.2,.97+(Math.random()-.5)*.02),z=zh.map(gt=>new Xr({color:I,map:w[gt].map,normalMap:w[gt].normalMap,normalScale:new he(0,0),toneMapped:!1,roughnessMap:w[gt].roughnessMap,metalnessMap:w[gt].roughnessMap,roughness:1,metalness:1,emissive:new Zt(16754237),emissiveIntensity:0})).map(m=>(m.onBeforeCompile=Kcel,m.customProgramCacheKey=()=>"kcel",m)),q=new Ri,nt=new Ze(M,z);nt.castShadow=!0,nt.receiveShadow=!1,q.add(nt);let Kol=new Ze(M,new ti({color:3873298,side:ln}));Kol.scale.setScalar(1.055);Kol.onBeforeRender=()=>{Kol.material.opacity=z[0].opacity,Kol.material.transparent=z[0].transparent};nt.add(Kol);let ct=new Ze(y,new ti({color:16761943,side:ln,transparent:!0,opacity:0,depthWrite:!1,toneMapped:!1}));ct.scale.setScalar(1.075),ct.visible=!1,q.add(ct);let wt=new Ze(A,new ti({visible:!1}));wt.userData.index=S,q.add(wt);let ht=new Ze(k,wt.material);ht.userData.index=S,nt.add(ht);let at=new Ze(N,new ti({map:v,color:1311746,transparent:!0,depthWrite:!1,opacity:.5}));at.scale.setScalar(1.75),at.renderOrder=1;let ut=new Ze(N,new ti({map:b,transparent:!0,depthWrite:!1,opacity:0,toneMapped:!1}));ut.scale.setScalar(2.7),ut.renderOrder=2,ut.visible=!1,q.visible=at.visible=!1,c.add(q,at,ut),F.push({group:q,inner:nt,shell:ct,hit:wt,pick:ht,blob:at,glow:ut,mats:z,tint:I,value:0,selected:!1,sel:0,baseY:.5,style:"bone",look:"procedural",mark:null,markShown:null,held:!1,innerFinal:new Ne,swapFrame:-1,swapEnd:0,swapped:0,rest:null,lift:null,selDir:1})}let U={},L={},C={},B=!1,O=new Zt(1,1,1),G=[],Y=0;function W(){if(Y=0,B)return;let S=G.shift();S&&(Z(S[0],S[1]),Y=setTimeout(W,0))}Xi.forEach(S=>Lf(S).then(I=>{if(B)return;U[S]=I;for(let q=1;q<=6;q++)G.push([S,q]);Y||(Y=setTimeout(W,0));let z=!1;for(let q of F)q.group.visible&&q.style===S&&(q.look!==S||q.markShown!==q.mark)&&(Tt(q),z=!0);z&&rn()},()=>{L[S]=!0}));function Z(S,I){let z=C[S]||(C[S]={});if(!z[I]){let q=Uh(S,I,U[S],m),nt=new wn(q.color);nt.colorSpace=Qe,nt.anisotropy=x;let ct=new wn(q.normal);ct.anisotropy=x,z[I]={map:nt,normalMap:ct,roughnessMap:new wn(q.orm)}}return z[I]}function et(S){if(S==="bone"||!U[S])return null;for(let I=1;I<=6;I++)Z(S,I);return C[S]}let K={},xt={};function tt(S){if(!S||K[S])return;let I=K[S]={state:"loading",prep:null},z=new Image;z.decoding="async",z.onload=()=>{if(B)return;try{I.prep=Df(z,m),I.state="ready"}catch{I.state="failed";return}let q=!1;for(let nt of F)nt.group.visible&&nt.mark===S&&(Tt(nt),q=!0);q&&rn()},z.onerror=()=>{I.state="failed"},z.src=S}function dt(S,I){let z=S+"|"+I;if(!xt[z]){let q=Uh(S,1,U[S],m,K[I].prep),nt=new wn(q.color);nt.colorSpace=Qe,nt.anisotropy=x;let ct=new wn(q.normal);ct.anisotropy=x,xt[z]={map:nt,normalMap:ct,roughnessMap:new wn(q.orm)}}return xt[z]}let Rt=S=>S==null||Array.isArray(S)&&S.every(I=>I==null||typeof I=="string");function Nt(S,I){S.mark=I||null,S.mark&&tt(S.mark)}function Tt(S){let I=et(S.style),z=I?S.style:"procedural",q=I&&S.mark&&K[S.mark]&&K[S.mark].state==="ready"?S.mark:null;if(S.look===z&&S.markShown===q)return;let nt=I||w;S.mats.forEach((ct,wt)=>{let ht=q&&zh[wt]===1?dt(S.style,q):nt[zh[wt]];ct.map=ht.map,ct.normalMap=ht.normalMap,ct.roughnessMap=ht.roughnessMap,ct.metalnessMap=ht.roughnessMap,ct.color.copy(I?O:S.tint),ct.normalScale.setScalar(I?1:1.1)}),S.look=z,S.markShown=q}let Ct=1,Xt=1,Yt=null,jt=null,me=!1,Kt=null,Fe=new Kr,ke=new Rn(new X(0,1,0),0),re=new X;function Ae(S,I){Fe.setFromCamera(new he(S/Ct*2-1,1-I/Xt*2),l);let z=Fe.ray.intersectPlane(ke,new X);return z?[z.x,z.z]:[0,0]}function Fn(S){l.position.set(0,S*Math.cos(h),S*Math.sin(h)),l.lookAt(0,0,0),l.near=S*.3,l.far=S*3,l.updateProjectionMatrix(),l.updateMatrixWorld()}function _e(S,I,z){return re.set(S,I,z).project(l),[(re.x+1)/2*Ct,(1-re.y)/2*Xt]}let Ce=1,_n=[0,0,0,0],An=1.4;function H(){Ct=Math.max(1,s.clientWidth),Xt=Math.max(1,s.clientHeight);let S=6,I,z,q,nt;if(i){let Ot=t.zone;I=Math.max(S,Ot[0]*Ct),q=Math.min(Ct-S,Ot[2]*Ct),z=Math.max(S,Ot[1]*Xt),nt=Math.min(Xt-S,Ot[3]*Xt),q-I<8&&(q=I+8),nt-z<8&&(nt=z+8);let ie=Math.min(q-I,nt-z),be=typeof t.dieSize=="function"?+t.dieSize(Ct,Xt):+t.dieSize;Ce=be>0&&isFinite(be)?be:ie/8}else{let Ot=Ct/Xt>=rM?"landscape":"portrait";Ot!==Yt&&(Yt=Ot,r.src=t.images[Ot]);let[ie,be]=t.imageSizes[Ot],Ke=Math.max(Ct/ie,Xt/be),Ft=(Ct-ie*Ke)/2,$e=(Xt-be*Ke)/2,fn=t.zones[Ot];I=Math.max(S,Ft+fn[0]*ie*Ke),q=Math.min(Ct-S,Ft+fn[2]*ie*Ke),z=Math.max(S,$e+fn[1]*be*Ke),nt=Math.min(Xt-S,$e+fn[3]*be*Ke),Ce=Math.max(t.dieImagePx*Ke,Math.min(q-I,nt-z)/10)}let ct=i?tM(q-I,nt-z):Math.min(q-I,nt-z)/6.5;Ce=Math.max(4,Math.min(Ce,ct)),Kt=[I,z,q,nt],l.aspect=Ct/Xt;let wt=Xt/(2*Math.tan(l.fov*Math.PI/180/2)),ht=wt/Ce;Fn(ht);for(let Ot=0;Ot<2;Ot++){let ie=Ae((I+q)/2,(z+nt)/2);re.set(ie[0],.5,ie[1]).applyMatrix4(l.matrixWorldInverse);let be=-re.z;be>0&&(ht*=wt/(Ce*be),Fn(ht))}let at=1+Ce*.04,ut=[Ce*.3,Ce*.68,Ce*.3,Ce*.05],gt=jt,Jt=null;for(let Ot=0;Ot<16;Ot++){let ie=I+ut[0],be=z+ut[1],Ke=q-ut[2],Ft=nt-ut[3];Jt=[Ae(ie,be),Ae(Ke,be),Ae(Ke,Ft),Ae(ie,Ft)];let $e=1/0,fn=-1/0,We=1/0,Zn=-1/0;for(let vn of Jt)for(let Ji of[0,An]){let[Fs,Ls]=_e(vn[0],Ji,vn[1]);$e=Math.min($e,Fs),fn=Math.max(fn,Fs),We=Math.min(We,Ls),Zn=Math.max(Zn,Ls)}let Vn=[I+at-$e,z+at-We,fn-(q-at),Zn-(nt-at)];_n=ut.slice();let $i=!0;for(let vn=0;vn<4;vn++)if(Vn[vn]>.05||Vn[vn]<-.5){let Ji=Math.max(0,ut[vn]+Vn[vn]+(Vn[vn]>0?.05:0));Math.abs(Ji-ut[vn])>.01&&(ut[vn]=Ji,$i=!1)}if($i)break}jt=Jt;let Ut=Math.max(...jt.map(Ot=>Math.hypot(Ot[0],Ot[1])))+3;f.position.set(-.7*Ut,1.3*Ut,-.3*Ut),f.target.position.set(0,0,0);let de=f.shadow.camera;de.left=-Ut,de.right=Ut,de.top=Ut,de.bottom=-Ut,de.near=.5,de.far=Ut*4,de.updateProjectionMatrix(),o.setPixelRatio(Math.min(window.devicePixelRatio||1,t.maxPixelRatio)),o.setSize(Ct,Xt,!1),gt&&Pe(gt,jt)}let un=new Ne;function Ie(S){S.rest?un.copy(S.rest.q).multiply(S.inner.quaternion):S.inner.getWorldQuaternion(un);let I=0,z=0;for(let q=0;q<8;q++)re.set(q&1?.5:-.5,q&2?.5:-.5,q&4?.5:-.5).applyQuaternion(un),I=Math.max(I,Math.abs(re.x)),z=Math.max(z,Math.abs(re.z));return[I+.02,z+.02]}function Pe(S,I){let z=q=>Math.min(1,Math.max(0,q));for(let q of F){if(!q.group.visible||q.held)continue;let nt=q.rest?q.rest.p:q.group.position,[ct,wt]=Ie(q),ht=S[0][1]+wt,at=S[3][1]-wt,ut=I[0][1]+wt,gt=I[3][1]-wt,Jt=z((nt.z-ht)/Math.max(1e-6,at-ht)),Ut=(ht+(at-ht)*Jt-S[0][1])/(S[3][1]-S[0][1]),de=S[0][0]+(S[3][0]-S[0][0])*Ut+ct,Ot=S[1][0]+(S[2][0]-S[1][0])*Ut-ct,ie=z((nt.x-de)/Math.max(1e-6,Ot-de)),be=ut+(gt-ut)*Jt,Ke=(be-I[0][1])/(I[3][1]-I[0][1]),Ft=I[0][0]+(I[3][0]-I[0][0])*Ke+ct,$e=I[1][0]+(I[2][0]-I[1][0])*Ke-ct;nt.x=Ft+($e-Ft)*ie,nt.z=be,q.lift=null,q.rest&&ci(q),st(q)}}function Et(){P?(me=!0,Ve()):H(),D&&Me(),rn()}function Ve(){Ct=Math.max(1,s.clientWidth),Xt=Math.max(1,s.clientHeight),l.aspect=Ct/Xt,l.updateProjectionMatrix(),o.setSize(Ct,Xt,!1)}let $t=typeof ResizeObserver<"u"?new ResizeObserver(Et):null;$t?$t.observe(s):window.addEventListener("resize",Et),r&&r.addEventListener("load",()=>{if(r.naturalWidth&&Yt){let S=t.imageSizes[Yt];(S[0]!==r.naturalWidth||S[1]!==r.naturalHeight)&&(t.imageSizes[Yt]=[r.naturalWidth,r.naturalHeight],Et())}}),H();function ne(S){if(!i)throw new Error("Dice3D.setZone : r\xE9serv\xE9 au mode calque (mount avec background: false)");t.zone=Uf(S),Et()}let P=null,E=null,$=null,pt=new Ne,lt=new Ne,vt=new Ne;function Mt(S,I){let z=Math.min(Math.floor(I),S.frameCount-1),q=Math.min(z+1,S.frameCount-1),nt=Math.min(1,I-z),ct=S.frames,wt=S.n;for(let ht=0;ht<wt;ht++){let at=(z*wt+ht)*yn,ut=(q*wt+ht)*yn,gt=F[ht];if(gt.group.position.set(ct[at]+(ct[ut]-ct[at])*nt,ct[at+1]+(ct[ut+1]-ct[at+1])*nt,ct[at+2]+(ct[ut+2]-ct[at+2])*nt),pt.set(ct[at+3],ct[at+4],ct[at+5],ct[at+6]),lt.set(ct[ut+3],ct[ut+4],ct[ut+5],ct[ut+6]),gt.group.quaternion.copy(pt).slerp(lt,nt),S.pull&&I<S.pullFrames){let Jt=I/S.pullFrames,Ut=1-Jt*Jt*Jt*(Jt*(6*Jt-15)+10);gt.group.position.x-=S.pull[0]*Ut,gt.group.position.z-=S.pull[1]*Ut}if(S.swap){let Jt=I<=gt.swapFrame?0:I>=gt.swapEnd?1:(I-gt.swapFrame)/(gt.swapEnd-gt.swapFrame),Ut=Jt*Jt*(3-2*Jt);Ut!==gt.swapped&&(gt.inner.quaternion.slerpQuaternions(vt,gt.innerFinal,Ut),gt.swapped=Ut)}gt.baseY=gt.group.position.y,st(gt)}}function st(S){let I=S.group.position;S.blob.position.set(I.x,.003,I.z);let z=Math.max(0,(S.rest?S.group.position.y:S.baseY)-.5);S.blob.material.opacity=.5*Math.max(0,1-z/2.2),S.blob.scale.setScalar(1.75+z*.35);let q=l.position,nt=(q.y-.006)/Math.max(1e-6,q.y-I.y);S.glow.position.set(q.x+(I.x-q.x)*nt,.006,q.z+(I.z-q.z)*nt)}function rt(){if(!P)return;let S=P;Mt(S.rec,S.rec.frameCount-1),P=null;for(let I=0;I<S.rec.n;I++){let z=F[I];z.rest={p:z.group.position.clone(),q:z.group.quaternion.clone()},z.lift=null}me&&(me=!1,H()),rn(),S.resolve()}let bt=["top-left","top","bottom"];function V(S,I){if(!Array.isArray(S)||S.length<1||S.length>Ps||S.some(ut=>!(ut>=1&&ut<=6&&ut===Math.floor(ut))))return Promise.reject(new Error("Dice3D.roll : 1 \xE0 6 valeurs enti\xE8res entre 1 et 6 attendues"));let z=I&&I.from||"top-left";if(bt.indexOf(z)<0)return Promise.reject(new Error("Dice3D.roll : from = 'top-left' | 'top' | 'bottom'"));let q=I&&I.styles;if(q!=null&&(!Array.isArray(q)||q.some(ut=>ut!=null&&Xi.indexOf(ut)<0)))return Promise.reject(new Error("Dice3D.roll : styles[i] = 'bone' | 'marble' | 'obsidian' | 'amber'"));let nt=I&&I.marks;if(!Rt(nt))return Promise.reject(new Error("Dice3D.roll : marks[i] = URL d'image | null"));rt(),xs(),dn(),me&&(me=!1,H()),ms(!1);let ct=S.length,wt=Math.random()*4294967296>>>0,ht=performance.now(),at;try{at=Ul(ct,jt,wt,{from:z})}catch(ut){return Promise.reject(ut)}$=at,E={simMs:performance.now()-ht,rejects:at.rejects,duration:at.duration,attempts:at.attempts,endFrame:at.frameCount-1,seed:wt,from:z,poly:jt.map(ut=>ut.slice())};for(let ut=0;ut<Ps;ut++){let gt=F[ut],Jt=ut<ct;if(gt.rest=null,gt.lift=null,gt.group.visible=gt.blob.visible=Jt,gt.selected=!1,gt.sel=0,ci(gt),!Jt){gt.value=0;continue}gt.value=S[ut],gt.style=q&&q[ut]||"bone",Nt(gt,nt&&nt[ut]),Tt(gt),gt.inner.quaternion.copy(Nf(Yn[S[ut]],at.tops[ut],Math.random()))}return new Promise(ut=>{{let gt=performance.now();P={rec:at,start:gt,last:gt,resolve:ut}}Mt(at,0),n()?rt():rn()})}function ot(S){ms(!1),S.group.visible=S.blob.visible=S.glow.visible=!1,S.shell.visible=!1,S.selected=!1,S.sel=0,S.value=0,S.group.position.y=S.baseY,S.held=!1,S.group.scale.setScalar(1),S.rest&&(S.group.position.copy(S.rest.p),S.group.quaternion.copy(S.rest.q)),S.rest=null,S.lift=null}function it(){P&&rt(),xs(),dn();for(let S of F)ot(S);rn()}let yt=new Ne,ft=new X,_t=new X,zt=new X,Wt=new X,mt=[new X(1,0,0),new X(0,1,0),new X(0,0,1)];function qt(S){S.group.updateMatrixWorld(!0);let I=1/0,z=-1/0,q=1/0,nt=-1/0;for(let de=0;de<8;de++){re.set(de&1?.5:-.5,de&2?.5:-.5,de&4?.5:-.5).applyMatrix4(S.inner.matrixWorld).project(l);let Ot=(re.x+1)/2*Ct,ie=(1-re.y)/2*Xt;I=Math.min(I,Ot),z=Math.max(z,Ot),q=Math.min(q,ie),nt=Math.max(nt,ie)}S.inner.getWorldQuaternion(yt);let ct=-1,wt=1;for(let de=0;de<3;de++){let Ot=Math.abs(ft.copy(mt[de]).applyQuaternion(yt).y);Ot>ct&&(ct=Ot,wt=de)}ft.copy(mt[wt]).applyQuaternion(yt),ft.y<0&&ft.negate(),_t.copy(mt[(wt+1)%3]).applyQuaternion(yt),_t.y=0,_t.normalize(),Wt.copy(S.group.position).addScaledVector(ft,.5),zt.setFromMatrixColumn(l.matrixWorld,0),zt.y=0,zt.normalize();let ht=_e(Wt.x-zt.x*.5,Wt.y,Wt.z-zt.z*.5),at=_e(Wt.x+zt.x*.5,Wt.y,Wt.z+zt.z*.5),ut=_e(Wt.x,Wt.y,Wt.z),gt=_e(Wt.x+_t.x*.5,Wt.y,Wt.z+_t.z*.5),Jt=Math.atan2(gt[1]-ut[1],gt[0]-ut[0])*180/Math.PI;Jt=((Jt+45)%90+90)%90-45;let Ut=de=>Math.round(de*100)/100;return{x:Ut((I+z)/2),y:Ut((q+nt)/2),size:Ut(Math.hypot(at[0]-ht[0],at[1]-ht[1])),angle:Ut(Jt)}}function ae(S){let I=F[S];return!I||!I.group.visible||P||D||I.held?null:qt(I)}function It(S){let I=Array.isArray(S)?S:[S];P&&rt(),dn();let z=[];if(D)return z;for(let q of I){let nt=F[q];!nt||!nt.group.visible||z.some(ct=>ct.index===q)||(z.push({index:q,...qt(nt)}),ot(nt))}return rn(),z}let ge=!1,qe=new Zt(16761943),li=new Zt(16732726),Eo=new Zt(16754237),br=new Zt(16730662),Vl=new Zt(1,1,1),Ao=new Zt(1,.3,.24),Sr=S=>S.selDir>0?1-Math.pow(1-S.sel,3):Math.pow(S.sel,3),zn=new Ne,ds=new Ne,wr=new X,Yi=new X,kn=new X;function To(S){let I=S.rest;zn.copy(I.q).multiply(S.inner.quaternion),wr.fromArray(Yn[S.value]).applyQuaternion(zn),ds.setFromUnitVectors(wr,So).multiply(zn);let z=Yn[S.value];Yi.set(Math.abs(z[0])>.5?0:1,0,Math.abs(z[0])>.5?1:0).applyQuaternion(ds),kn.setFromMatrixColumn(l.matrixWorld,0),kn.y=0,kn.normalize();let q=Math.atan2(kn.z*Yi.x-kn.x*Yi.z,kn.x*Yi.x+kn.z*Yi.z),nt=q-Math.round(q/(Math.PI/2))*(Math.PI/2),ct=new Ne().setFromAxisAngle(So,-nt).multiply(ds),wt=ct.clone().multiply(zn.copy(S.inner.quaternion).invert()),ht=new X(I.p.x,.5+iM,I.p.z),at=[ct.x,ct.y,ct.z,ct.w],ut=[];for(let Ot of F){if(Ot===S||!Ot.group.visible||Ot.held||!Ot.rest)continue;let ie=Ot.selected&&Ot.lift?Ot.lift:Ot.rest,be=ie.q.clone().multiply(Ot.inner.quaternion);ut.push({p:[ie.p.x,ie.p.y,ie.p.z],q:[be.x,be.y,be.z,be.w]})}let gt=Dh(jt),Jt=0,Ut=0,de=!1;for(let Ot=0;Ot<40;Ot++){let ie=0,be=0,Ke=!1,Ft=[ht.x+Jt,ht.y,ht.z+Ut];for(let We of ut){if(!zl(Ft,at,We.p,We.q,.505))continue;Ke=!0;let Zn=Ft[0]-We.p[0],Vn=Ft[2]-We.p[2],$i=Math.hypot(Zn,Vn)||1;ie+=Zn/$i,be+=Vn/$i}for(let We of gt){let Zn=(Ft[0]-We.p[0])*We.n[0]+(Ft[2]-We.p[1])*We.n[1],Vn=_r(at,We.n[0],We.n[1]);Zn<Vn+.01&&(Ke=!0,ie+=We.n[0]*2,be+=We.n[1]*2)}if(!Ke){de=!0;break}let $e=Math.hypot(ie,be)||1;Jt+=ie/$e*.025,Ut+=be/$e*.025;let fn=Math.hypot(Jt,Ut);fn>Oh&&(Jt*=Oh/fn,Ut*=Oh/fn)}return ht.x+=Jt,ht.z+=Ut,{p:ht,q:wt,nudge:Math.hypot(Jt,Ut),clear:de}}function ci(S){let I=Sr(S);for(let z of S.mats)z.emissiveIntensity=.14*I,z.emissive.copy(ge?br:Eo);S.shell.visible=I>.01,S.shell.material.opacity=.9*I,S.shell.material.color.copy(ge?li:qe),S.glow.visible=I>.01&&S.group.visible,S.glow.material.opacity=.75*I,S.glow.material.color.copy(ge?Ao:Vl),!(!S.rest||S.held)&&(I<=0?(S.group.position.copy(S.rest.p),S.group.quaternion.copy(S.rest.q)):(S.lift||(S.lift=To(S)),S.group.position.lerpVectors(S.rest.p,S.lift.p,I),S.group.quaternion.slerpQuaternions(S.rest.q,S.lift.q,I)),st(S))}function fs(S){ge=!!S;for(let I of F)I.group.visible&&!I.held&&ci(I);rn()}function Gl(S,I){let z=F[S];if(!(!z||!z.group.visible||P||z.held)){if(I=!!I,I!==z.selected){let q=Sr(z);z.selDir=I?1:-1,z.sel=I?1-Math.cbrt(1-q):Math.cbrt(q),I&&z.sel<=0&&(z.lift=null)}z.selected=I,n()&&(z.sel=z.selected?1:0,ci(z)),rn()}}let ps=!0;function Er(S,I){if(P||!ps||D||Q)return-1;let z=a.getBoundingClientRect();if(!z.width||!z.height||S<z.left||S>z.right||I<z.top||I>z.bottom)return-1;let q=(S-z.left)/z.width*Ct,nt=(I-z.top)/z.height*Xt;Fe.setFromCamera(new he(q/Ct*2-1,1-nt/Xt*2),l);let ct=F.filter(gt=>gt.group.visible);c.updateMatrixWorld();let wt=Fe.intersectObjects(ct.map(gt=>gt.pick),!1);if(wt.length)return wt[0].object.userData.index;let ht=Fe.intersectObjects(ct.map(gt=>gt.hit),!1),at=-1,ut=1/0;for(let gt of ht){let Jt=gt.object.userData.index,Ut=qt(F[Jt]),de=Math.hypot(Ut.x-q,Ut.y-nt);de<ut&&(ut=de,at=Jt)}return at}function Co(S){if(S.target===a)return!0;let I=a.style.pointerEvents;a.style.pointerEvents="auto";let z=document.elementFromPoint(S.clientX,S.clientY);return a.style.pointerEvents=I,z===a}function ms(S){a.style.pointerEvents=S?"auto":"none",a.style.cursor=S?"pointer":""}function Ro(S){let I=Er(S.clientX,S.clientY);if(I<0||!Co(S))return;S.stopPropagation(),S.preventDefault();let z={value:F[I].value,selected:F[I].selected};Vh.forEach(q=>{try{q(I,z)}catch(nt){setTimeout(()=>{throw nt})}})}function Ar(S){if(S.pointerType&&S.pointerType!=="mouse")return;let I=Er(S.clientX,S.clientY);ms(I>=0&&Co(S))}function T(S){ps=!!S,ps||ms(!1)}window.addEventListener("click",Ro,!0),window.addEventListener("pointermove",Ar,{capture:!0,passive:!0});let D=null,Q=null,J=null,j=new Rn(new X(0,1,0),-us),St=new X,Dt=new X,At=new X,Pt=new Ne,Ht=new Ne,te=.06,fe=.045,kt=1500;function le(S,I,z){return Fe.setFromCamera(new he(S/Ct*2-1,1-I/Xt*2),l),Fe.ray.intersectPlane(j,z)}function ze(S){return Ol(jt,S,te+.04)}function Se(S,I){return xf(jt,D.relM,S,I,0)}function Te(S,I){let z=1/0,q=-1/0,nt=1/0,ct=-1/0;for(let wt of D.cluster){Ht.fromArray(wt.q);for(let ht=0;ht<8;ht++){Dt.set(ht&1?.5:-.5,ht&2?.5:-.5,ht&4?.5:-.5).applyQuaternion(Ht);let[at,ut]=_e(S+wt.p[0]+Dt.x,us+wt.p[1]+Dt.y,I+wt.p[2]+Dt.z);z=Math.min(z,at),q=Math.max(q,at),nt=Math.min(nt,ut),ct=Math.max(ct,ut)}}return[z,nt,q,ct]}function Xe(S,I){let z=4+Ce*.1,q=Math.min(Ct,Math.max(0,S)),nt=Math.min(Xt,Math.max(0,I));for(let ct=0;ct<6;ct++){let wt=le(q,nt,St);if(!wt){q=Ct/2,nt=Xt/2;continue}let ht=Te(wt.x,wt.z),at=ht[2]-ht[0]>Ct-2*z?Ct/2-(ht[0]+ht[2])/2:ht[0]<z?z-ht[0]:ht[2]>Ct-z?Ct-z-ht[2]:0,ut=ht[3]-ht[1]>Xt-2*z?Xt/2-(ht[1]+ht[3])/2:ht[1]<z?z-ht[1]:ht[3]>Xt-z?Xt-z-ht[3]:0;if(Math.abs(at)<.05&&Math.abs(ut)<.05)break;q+=at,nt+=ut}return[q,nt]}let Bt=(S,I)=>S>=0&&S<=Ct&&I>=0&&I<=Xt;function Ge(){let S=D,I=S.px+S.ox,z=S.py+S.oy;[S.tx,S.ty]=Bt(S.px,S.py)?[I,z]:Xe(I,z),S.ox=S.tx-S.px,S.oy=S.ty-S.py}function Me(){D.wallM=ze(D.cluster),D.relM=Ol(jt,D.cluster,.02),Ge(),Bt(D.sx,D.sy)||([D.sx,D.sy]=Xe(D.sx,D.sy)),He(performance.now())}function bi(S){let I=D;if((I.ox||I.oy)&&Bt(I.px,I.py)){let q=Math.hypot(I.ox,I.oy),nt=n()?1:Math.min(1,Math.max(1-Math.exp(-S/fe),kt*S/q)),ct=-I.ox*nt,wt=-I.oy*nt,ht=I.px-I.fpx,at=I.py-I.fpy,ut=ht*ht+at*at,gt=ct*ht+wt*at;if(ut>0&&gt<0&&ut+gt<.5*ut){let Jt=-.5*ut/gt;ct*=Jt,wt*=Jt}I.ox+=ct,I.oy+=wt,Math.hypot(I.ox,I.oy)<.05&&(I.ox=I.oy=0),Ge()}I.fpx=I.px,I.fpy=I.py;let z=n()?1:1-Math.exp(-S*26);I.sx+=(I.tx-I.sx)*z,I.sy+=(I.ty-I.sy)*z}function He(S){let I=D,z=le(I.sx,I.sy,St)||St.set(0,us,0),q=!n(),nt=(S-I.t0)/1e3,ct=q?.82+.18*(1-Math.pow(1-Math.min(1,nt/.14),3)):1,wt=.55+.45*Math.pow(Math.max(0,Math.sin(nt*Math.PI*2*1.7)),3);for(let ht=0;ht<I.n;ht++){let at=F[ht],ut=I.cluster[ht],gt=I.phases[ht],Jt=0,Ut=0,de=0,Ot=0;if(q){let ie=te*wt;Jt=ie*(.6*Math.sin(nt*46+gt[0])+.4*Math.sin(nt*73+gt[1])),Ut=ie*.7*Math.sin(nt*59+gt[2]),de=ie*(.6*Math.sin(nt*51+gt[3])+.4*Math.sin(nt*67+gt[1])),Ot=.13*wt*Math.sin(nt*55+gt[4])}at.group.position.set(z.x+ut.p[0]+Jt,us+ut.p[1]+Ut,z.z+ut.p[2]+de),Pt.setFromAxisAngle(At.fromArray(gt[5]),Ot),at.group.quaternion.fromArray(ut.q).premultiply(Pt),at.group.scale.setScalar(ct),at.baseY=at.group.position.y,st(at)}}let gs=S=>S==null||Array.isArray(S)&&S.every(I=>I==null||Xi.indexOf(I)>=0);function Jn(S){S=S||{};let I=S.count;if(!(I>=1&&I<=Ps&&I===Math.floor(I))||!gs(S.styles)||!Rt(S.marks)||P)return!1;xs(),dn(),me&&(me=!1,H()),ms(!1);for(let ht of F)ot(ht);let z=performance.now(),q=vf(I,Math.random),nt=q.map(()=>{let ht=Math.random()*Math.PI*2,at=Math.random()*2-1,ut=Math.sqrt(1-at*at);return[0,1,2,3,4].map(()=>Math.random()*Math.PI*2).concat([[ut*Math.cos(ht),at,ut*Math.sin(ht)]])}),ct=+S.x,wt=+S.y;(!isFinite(ct)||!isFinite(wt))&&(ct=(Kt[0]+Kt[2])/2,wt=(Kt[1]+Kt[3])/2),D={n:I,cluster:q,phases:nt,styles:S.styles||null,marks:S.marks||null,t0:z,hist:[{t:z,x:ct,y:wt}],px:ct,py:wt,fpx:ct,fpy:wt,ox:0,oy:0},D.wallM=ze(q),D.relM=Ol(jt,q,.02),Ge(),D.sx=D.tx,D.sy=D.ty;for(let ht=0;ht<I;ht++){let at=F[ht];at.held=!0,at.value=0,at.selected=!1,at.sel=0,at.style=S.styles&&S.styles[ht]||"bone",Nt(at,S.marks&&S.marks[ht]),Tt(at),at.inner.quaternion.identity(),at.swapped=0,at.group.visible=at.blob.visible=!0,ci(at)}return He(z),rn(),!0}function Si(S,I){if(!D||(S=+S,I=+I,!isFinite(S)||!isFinite(I)))return;let z=performance.now();for(D.hist.push({t:z,x:S,y:I});D.hist.length>2&&z-D.hist[0].t>160;)D.hist.shift();D.px=S,D.py=I,Ge(),n()&&Bt(S,I)&&(D.ox=D.oy=0,Ge()),n()&&(D.sx=D.tx,D.sy=D.ty,He(z)),rn()}function xe(S){let I=D.hist.filter(ct=>S-ct.t<=100);if(I.length<2)return[0,0];let z=I[0],q=I[I.length-1],nt=(q.t-z.t)/1e3;return S-q.t>70||nt<.008?[0,0]:[(q.x-z.x)/nt,(q.y-z.y)/nt]}function je(S,I){let z=S.firstContact?S.firstContact[I]:30,q=Math.min(z-1,60),nt=Math.min(4,Math.max(1,q-8));return q-nt<4&&(q=nt+4),[nt,q]}function Ln(S,I){if(I=I||{},!Array.isArray(S)||S.length<1||S.length>Ps||S.some(Vt=>!(Vt>=1&&Vt<=6&&Vt===Math.floor(Vt))))return Promise.reject(new Error("Dice3D.release : 1 \xE0 6 valeurs enti\xE8res entre 1 et 6 attendues"));if(!gs(I.styles))return Promise.reject(new Error("Dice3D.release : styles[i] = 'bone' | 'marble' | 'obsidian' | 'amber'"));if(!Rt(I.marks))return Promise.reject(new Error("Dice3D.release : marks[i] = URL d'image | null"));if(!D)return dn(),V(S,{styles:I.styles,marks:I.marks});let z=S.length,q=I.styles||D.styles,nt=I.marks||D.marks;if(z!==D.n){let Vt=D.hist,oe=D.sx,Tn=D.sy;Jn({count:z,styles:q,marks:nt,x:oe,y:Tn}),D.hist=Vt,D.sx=oe,D.sy=Tn}let ct=D,wt=performance.now(),ht=Number(I.vx),at=Number(I.vy),ut=I.vx!=null&&I.vy!=null&&isFinite(ht)&&isFinite(at);ut||([ht,at]=xe(wt));let gt=Math.hypot(ht,at),Jt=gt>=eM*Ce,Ut=le(ct.sx,ct.sy,new X)||new X(0,us,0),de=ct.cluster.map(Vt=>({p:[Ut.x+Vt.p[0],us+Vt.p[1],Ut.z+Vt.p[2]],q:Vt.q.slice()})),Ot=null,ie=0;if(Jt){let Vt=Math.min(.05,30/gt),oe=le(ct.sx+ht*Vt,ct.sy+at*Vt,new X);if(oe){let Tn=(oe.x-Ut.x)/Vt,Cn=(oe.z-Ut.z)/Vt;ie=Math.hypot(Tn,Cn),ie>1e-6&&(Ot=[Tn/ie,Cn/ie])}}let be=Math.random()*4294967296>>>0,Ke=performance.now(),Ft=null,$e=Se(Ut.x,Ut.z);if($e[2]&&Ot&&Math.hypot($e[0]-Ut.x,$e[1]-Ut.z)>1e-6){let Vt=Se($e[0]-Ot[0]*1.5,$e[1]-Ot[1]*1.5);Vt[2]&&($e=Vt)}let fn=[$e[0]-Ut.x,$e[1]-Ut.z];try{Ft=Nh(z,jt,be,{starts:de,dir:Ot,handU:ie,pull:fn})}catch{Ft=null}let We=Vt=>!Vt||Vt.fallback?2:Ot&&Vt.dir?1-(Ot[0]*Vt.dir[0]+Ot[1]*Vt.dir[1]):0;if(Ot&&(fn[0]||fn[1])&&We(Ft)>.3){let Vt=0,oe=0;for(let Bs of jt)Vt+=Bs[0],oe+=Bs[1];let Tn=Se(Vt/jt.length-Ot[0]*1.5,oe/jt.length-Ot[1]*1.5),Cn=null;try{Cn=Nh(z,jt,be+104729>>>0,{starts:de,dir:Ot,handU:ie,pull:[Tn[0]-Ut.x,Tn[1]-Ut.z]})}catch{Cn=null}Cn&&We(Cn)<We(Ft)&&(Ft=Cn)}for(let Vt=1;!Ft&&Vt<=6;Vt++)try{Ft=Ul(z,jt,be+7919*Vt>>>0,{from:"top-left"}),Ft.fallback="top-left"}catch{Ft=null}if(!Ft)return xs(),rn(),Promise.reject(new Error("Dice3D.release : aucun lancer valide"));let Zn=performance.now()-Ke;if(D=null,$=Ft,Ft.swap=!Ft.fallback,Ft.pull){let Vt=Math.hypot(Ft.pull[0],Ft.pull[1]);Ft.pullFrames=Math.max(30,Math.min(96,Math.round(30+Vt*10)))}E={simMs:Zn,rejects:Ft.rejects,duration:Ft.duration,attempts:Ft.attempts,endFrame:Ft.frameCount-1,seed:be,from:Ft.fallback||"hand",poly:jt.map(Vt=>Vt.slice())};for(let Vt=0;Vt<Ps;Vt++){let oe=F[Vt],Tn=Vt<z;if(oe.held=!1,oe.group.scale.setScalar(1),oe.rest=null,oe.lift=null,oe.group.visible=oe.blob.visible=Tn,oe.selected=!1,oe.sel=0,ci(oe),!Tn){oe.value=0;continue}oe.value=S[Vt],I.styles&&(oe.style=I.styles[Vt]||"bone"),I.marks&&Nt(oe,I.marks[Vt]),Tt(oe),Ft.fallback?oe.inner.quaternion.copy(Nf(Yn[S[Vt]],Ft.tops[Vt],Math.random())):(oe.innerFinal.copy(oM(Yn[S[Vt]],Ft.tops[Vt],Math.random())),[oe.swapFrame,oe.swapEnd]=je(Ft,Vt),oe.inner.quaternion.identity(),oe.swapped=0)}let Vn=Ft.v0||[0,0],$i=_e(Ut.x,us,Ut.z),vn=_e(Ut.x+Vn[0]*.02,us,Ut.z+Vn[1]*.02),Ji=vn[0]-$i[0],Fs=vn[1]-$i[1],Ls=Math.hypot(Ji,Fs)||1,Hl=0,Hh=Ft.pull||[0,0];for(let Vt=0;Vt<z;Vt++)for(let oe=0;oe<3;oe++)Hl=Math.max(Hl,Math.abs(Ft.frames[Vt*yn+oe]-(oe===0?Hh[0]:oe===2?Hh[1]:0)-de[Vt].p[oe]));let Wh=Vt=>{let oe=0,Tn=0,Cn=Ft.pull?Math.min(1,Vt/Ft.pullFrames):1,Bs=1-Cn*Cn*Cn*(Cn*(6*Cn-15)+10);for(let ql=0;ql<z;ql++){let Xl=(Vt*z+ql)*yn,[qf,Xf]=_e(Ft.frames[Xl]-(Ft.pull?Ft.pull[0]*Bs:0),Ft.frames[Xl+1],Ft.frames[Xl+2]-(Ft.pull?Ft.pull[1]*Bs:0));oe+=qf/z,Tn+=Xf/z}return[oe,Tn]},qh=Ft.firstContact?Math.min(...Ft.firstContact.slice(0,z)):99,Xh=Math.max(2,Math.min(6,qh-1,Ft.frameCount-1)),Yh=Wh(0),$h=Wh(Xh),Ds=[$h[0]-Yh[0],$h[1]-Yh[1]],Wl=Math.hypot(Ds[0],Ds[1])||1,Ns=Ft.plan;return J={shownDir:[Ds[0]/Wl,Ds[1]/Wl],shownFrames:Xh,firstContact:qh,shownCos:Jt?(Ds[0]*ht+Ds[1]*at)/(Wl*gt):null,velocity:[ht,at],given:ut,fling:Jt,start:[ct.sx,ct.sy],inside:Ns?Ns.inside:null,cos:Jt?(Ji*ht+Fs*at)/(Ls*gt):null,actualDir:[Ji/Ls,Fs/Ls],bentDeg:Ns&&Ns.requested&&Ft.dir?Math.acos(Math.max(-1,Math.min(1,Ns.requested[0]*Ft.dir[0]+Ns.requested[1]*Ft.dir[1])))*180/Math.PI:0,pull:Ft.pull?+Math.hypot(Ft.pull[0],Ft.pull[1]).toFixed(3):0,pullMs:Ft.pull?Math.round(Ft.pullFrames*En*1e3):0,fallback:Ft.fallback||null,variant:Ft.variant==null?null:Ft.variant,attempts:Ft.attempts,rejects:Ft.rejects,simMs:Zn,handU:ie,speed:Ft.speed==null?null:Ft.speed,startGap:Ft.fallback?null:Hl,swaps:F.slice(0,z).map(Vt=>Ft.fallback?null:{from:Vt.swapFrame,to:Vt.swapEnd,deg:+(kh(Vt.innerFinal)*180/Math.PI).toFixed(1)})},new Promise(Vt=>{{let oe=performance.now();P={rec:Ft,start:oe,last:oe,resolve:Vt}}Mt(Ft,0),n()?rt():rn()})}function Le(){if(!D)return;let S=D.n;if(D=null,n()){for(let I=0;I<S;I++)ot(F[I]);rn();return}Q={t0:performance.now(),list:F.slice(0,S)};for(let I of Q.list)for(let z of I.mats)z.transparent=!0,z.needsUpdate=!0;rn()}function Ye(S){let I=Math.min(1,(S-Q.t0)/nM);if(I>=1)return dn(),!1;let z=1-I*I;for(let q of Q.list){for(let nt of q.mats)nt.opacity=z;q.group.scale.setScalar(.85+.15*z),q.blob.material.opacity*=z}return!0}function dn(){if(Q){for(let S of Q.list){for(let I of S.mats)I.opacity=1,I.transparent=!1,I.needsUpdate=!0;ot(S)}Q=null,rn()}}function xs(){if(!D)return;let S=D.n;D=null;for(let I=0;I<S;I++)ot(F[I])}function kf(){return!!D}let Tr=0,Io=0,Gh=0;function rn(){Tr||(Tr=requestAnimationFrame(Vf))}function Vf(S){Tr=0,Gh++;let I=Io?Math.min(.05,(S-Io)/1e3):.016;Io=S;let z=!1;if(D&&(bi(I),He(S),n()||(z=!0)),Q&&Ye(S)&&(z=!0),P){let q=S-(P.last||S);if(q>250&&(P.shift||0)<1200){let ct=Math.min(q-16.666666666666668,1200-(P.shift||0));P.start+=ct,P.shift=(P.shift||0)+ct}P.last=S;let nt=(S-P.start)/1e3/En;nt>=P.rec.frameCount-1?rt():(Mt(P.rec,Math.max(0,nt)),z=!0)}for(let q of F){if(!q.group.visible||q.held)continue;let nt=q.selected?1:0;if(q.sel!==nt){let ct=I*1e3/sM;q.sel=nt>q.sel?Math.min(nt,q.sel+ct):Math.max(nt,q.sel-ct),z=!0}ci(q)}o.render(c,l),z?rn():Io=0}rn();let Gf={faces(){let S=[],I=new Ne;for(let z of F){if(!z.group.visible)continue;z.inner.getWorldQuaternion(I);let q=-2,nt=0;for(let ct in Yn){let wt=re.fromArray(Yn[ct]).applyQuaternion(I).dot(So);wt>q&&(q=wt,nt=+ct)}S.push(nt)}return S},looks(){let S=new Ne,I=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];return F.filter(z=>z.group.visible).map(z=>{z.inner.getWorldQuaternion(S);let q=-2,nt=0;I.forEach((gt,Jt)=>{let Ut=re.fromArray(gt).applyQuaternion(S).dot(So);Ut>q&&(q=Ut,nt=Jt)});let ct=z.mats[nt].map,wt=z.look==="procedural"?w:C[z.look],ht=0;for(let gt=1;gt<=6;gt++)wt[gt].map===ct&&(ht=gt);let at=z.markShown&&xt[z.look+"|"+z.markShown],ut=!!(at&&at.map===ct);return ut&&(ht=1),{style:z.style,look:z.look,texValue:ht,mark:z.mark,markShown:z.markShown,markOnTop:ut}})},stylesReady:()=>Xi.filter(S=>U[S]||L[S]).length===Xi.length,marksReady:()=>Object.values(K).every(S=>S.state!=="loading"),marks:()=>({images:Object.fromEntries(Object.entries(K).map(([S,I])=>[S,I.state])),faces:Object.keys(xt)}),glow(S){let I=F[S];if(!I||!I.group.visible)return null;I.glow.updateMatrixWorld(!0);let z=1/0,q=-1/0,nt=1/0,ct=-1/0;for(let[ht,at]of[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){re.set(ht,0,at).applyMatrix4(I.glow.matrixWorld).project(l);let ut=(re.x+1)/2*Ct,gt=(1-re.y)/2*Xt;z=Math.min(z,ut),q=Math.max(q,ut),nt=Math.min(nt,gt),ct=Math.max(ct,gt)}let wt=ht=>Math.round(ht*100)/100;return{visible:I.glow.visible,opacity:wt(I.glow.material.opacity),x:wt((z+q)/2),y:wt((nt+ct)/2),w:wt(q-z),h:wt(ct-nt)}},warmed:()=>Xi.filter(S=>U[S]||L[S]).length===Xi.length&&!G.length,state(){c.updateMatrixWorld();let S=F.filter(at=>at.group.visible),I=S.map(at=>{let ut=at.group.position;return[+ut.x.toFixed(4),+ut.y.toFixed(4),+ut.z.toFixed(4)]}),z=S.map(at=>at.group.quaternion.toArray().map(ut=>+ut.toFixed(5))),q=S.length?Math.min(...S.map(at=>Mo(jt,at.group.position.x,at.group.position.z))):null,nt=!0,ct=!0,wt=[-1e9,""];for(let at of S)for(let ut=0;ut<8;ut++){re.set(ut&1?.5:-.5,ut&2?.5:-.5,ut&4?.5:-.5).applyMatrix4(at.inner.matrixWorld).project(l),(Math.abs(re.x)>1||Math.abs(re.y)>1)&&(nt=!1);let gt=(re.x+1)/2*Ct,Jt=(1-re.y)/2*Xt,Ut=Math.max(Kt[0]-gt,gt-Kt[2],Kt[1]-Jt,Jt-Kt[3]);Ut>wt[0]&&(wt=[+Ut.toFixed(1),["g","d","h","b"][[Kt[0]-gt,gt-Kt[2],Kt[1]-Jt,Jt-Kt[3]].indexOf(Ut)]]),Ut>0&&(ct=!1)}return{screen:S.map(at=>(re.copy(at.group.position).project(l),[Math.round((re.x+1)/2*Ct),Math.round((1-re.y)/2*Xt)])),inZonePx:ct,overflow:wt,zonePx:Kt.map(at=>+at.toFixed(2)),indices:S.map(at=>F.indexOf(at)),diePx:+Ce.toFixed(2),insets:_n.map(at=>+at.toFixed(1)),interactive:ps,invalid:ge,overlay:i,rolling:!!P,holding:!!D,fading:!!Q,count:S.length,values:S.map(at=>at.value),positions:I,quats:z,minInside:q,onScreen:nt,selected:S.map(at=>at.selected),orient:Yt,size:[Ct,Xt],lastRoll:E&&{duration:E.duration,attempts:E.attempts,rejects:E.rejects,simMs:+E.simMs.toFixed(1),endFrame:E.endFrame},poly:jt.map(at=>at.map(ut=>+ut.toFixed(2)))}},skip(){rt()},hand(){if(!D)return null;let S=le(D.sx,D.sy,new X),I=Dh(jt);return{n:D.n,anchor:[D.sx,D.sy],target:[D.tx,D.ty],offset:[D.ox,D.oy],pointer:[D.px,D.py],wallMargins:D.wallM.map(z=>+z.toFixed(3)),screen:F.slice(0,D.n).map(z=>_e(z.group.position.x,z.group.position.y,z.group.position.z).map(q=>+q.toFixed(1))),visible:F.slice(0,D.n).map(z=>{let[q,nt]=_e(z.group.position.x,z.group.position.y,z.group.position.z);return z.group.visible&&z.group.scale.x>.5&&z.mats[0].opacity>.5&&q>=0&&q<=Ct&&nt>=0&&nt<=Xt}),frames:Gh,world:S?[S.x,S.z]:null,footInside:S?Math.min(...I.map((z,q)=>(S.x-z.p[0])*z.n[0]+(S.z-z.p[1])*z.n[1]-D.wallM[q]+te+.04)):null,region:[[-1e5,-1e5],[1e5,-1e5],[1e5,1e5],[-1e5,1e5]].map(([z,q])=>{let[nt,ct]=Xe(z,q),wt=le(nt,ct,new X);return wt?[wt.x,wt.z]:null})}},dice(){return F.filter(S=>S.group.visible).map(S=>{let[I,z]=_e(S.group.position.x,S.group.position.y,S.group.position.z);return{screen:[+I.toFixed(1),+z.toFixed(1)],y:+S.group.position.y.toFixed(3),scale:S.group.scale.x,opacity:S.mats[0].opacity,onCanvas:I>=0&&I<=Ct&&z>=0&&z<=Xt,held:!!S.held}})},lastThrow(){return J},pose(S){let I=F[S];if(!I||!I.group.visible||!I.rest)return null;let z=I.group.quaternion.clone().multiply(I.inner.quaternion),q=new X().fromArray(Yn[I.value]).applyQuaternion(z),nt=-2,ct=0;for(let Ot in Yn){let ie=re.fromArray(Yn[Ot]).applyQuaternion(z).dot(So);ie>nt&&(nt=ie,ct=+Ot)}let wt=Yn[I.value],ht=new X(Math.abs(wt[0])>.5?0:1,0,Math.abs(wt[0])>.5?1:0).applyQuaternion(z),at=new X().setFromMatrixColumn(l.matrixWorld,0);at.y=0,at.normalize(),ht.y=0,ht.normalize();let ut=Math.atan2(at.z*ht.x-at.x*ht.z,at.x*ht.x+at.z*ht.z),gt=Math.abs(ut-Math.round(ut/(Math.PI/2))*(Math.PI/2))*180/Math.PI,Jt=[z.x,z.y,z.z,z.w],Ut=I.group.position.toArray(),de=0;for(let Ot of F){if(Ot===I||!Ot.group.visible||Ot.held)continue;let ie=Ot.group.quaternion.clone().multiply(Ot.inner.quaternion);zl(Ut,Jt,Ot.group.position.toArray(),[ie.x,ie.y,ie.z,ie.w],.5)&&de++}return{value:I.value,top:ct,tiltDeg:Math.acos(Math.min(1,q.y))*180/Math.PI,yawDeg:gt,bottom:I.group.position.y-.5,sel:I.sel,selected:I.selected,restDp:I.group.position.distanceTo(I.rest.p),restDq:1-Math.abs(I.group.quaternion.dot(I.rest.q)),nudge:I.lift?I.lift.nudge:0,overlaps:de,minInside:Mo(jt,I.group.position.x,I.group.position.z)}},topFace(S){let I=F[S];if(!I||!I.group.visible||P)return null;I.group.updateMatrixWorld(!0),I.inner.getWorldQuaternion(yt);let z=-1,q=1;for(let wt=0;wt<3;wt++){let ht=Math.abs(ft.copy(mt[wt]).applyQuaternion(yt).y);ht>z&&(z=ht,q=wt)}ft.copy(mt[q]).applyQuaternion(yt),ft.y<0&&ft.negate(),Wt.copy(I.group.position).addScaledVector(ft,.5);let nt=_e(Wt.x,Wt.y,Wt.z),ct=_e(Wt.x,Wt.y,Wt.z-.175);return{center:nt,back:ct}},trajectory(){if(!$)return null;let S=0,I=0,z=1/0,q=$.frames,nt=$.n;for(let ht=0;ht<$.frameCount;ht++){let at=!1;for(let ut=0;ut<nt;ut++){let gt=(ht*nt+ut)*yn;I=Math.max(I,q[gt+1]),re.set(q[gt],q[gt+1],q[gt+2]).project(l);let Jt=(re.x+1)/2*Ct,Ut=(1-re.y)/2*Xt;z=Math.min(z,Jt,Ut,Ct-Jt,Xt-Ut),(Math.abs(re.x)>1||Math.abs(re.y)>1)&&(at=!0)}at&&S++}let ct=0,wt=0;for(let ht=0;ht<nt;ht++){let[at,ut]=_e(q[ht*yn],q[ht*yn+1],q[ht*yn+2]);ct+=at/nt,wt+=ut/nt}return{frames:$.frameCount,offFrames:S,maxHeight:+I.toFixed(2),minMarginPx:Math.round(z),start:[Math.round(ct),Math.round(wt)],from:E.from}},render(){o.render(c,l)}};function Hf(){if(B=!0,Y&&clearTimeout(Y),Tr&&cancelAnimationFrame(Tr),$t?$t.disconnect():window.removeEventListener("resize",Et),window.removeEventListener("click",Ro,!0),window.removeEventListener("pointermove",Ar,{capture:!0}),P){let S=P.resolve;P=null,S()}c.traverse(S=>{S.geometry&&S.geometry.dispose(),(Array.isArray(S.material)?S.material:S.material?[S.material]:[]).forEach(z=>z.dispose())}),Object.values(w).forEach(S=>{S.map.dispose(),S.normalMap.dispose(),S.roughnessMap.dispose()}),Object.values(C).forEach(S=>Object.values(S).forEach(I=>{I.map.dispose(),I.normalMap.dispose(),I.roughnessMap.dispose()})),Object.values(xt).forEach(S=>{S.map.dispose(),S.normalMap.dispose(),S.roughnessMap.dispose()}),v.dispose(),b.dispose(),c.environment&&c.environment.dispose(),d.dispose(),o.dispose(),a.remove(),r&&r.remove()}function Wf(){if(!P)return 0;let S=performance.now(),I=P.start+(P.rec.frameCount-1)*En*1e3,z=S-(P.last||S);return z>250&&(I+=Math.max(0,Math.min(z-1e3/60,1200-(P.shift||0)))),Math.max(1,Math.round(I-S))}return{roll:V,clear:it,remove:It,screenPosition:ae,setSelected:Gl,setInvalid:fs,setInteractive:T,setZone:ne,grab:Jn,moveHand:Si,release:Ln,cancelGrab:Le,holding:kf,rollTimeLeft:Wf,destroy:Hf,test:Gf,renderer:o}}function hM(s){let t=new ir,e=new Wr(10,32,16),n=e.attributes.position,i=[],r=new Zt(16769716),o=new Zt(8010274),a=new Zt(3804167),c=new Zt;for(let d=0;d<n.count;d++){let u=n.getY(d)/10;u>0?c.copy(o).lerp(r,Math.pow(u,.7)):c.copy(o).lerp(a,Math.pow(-u,.6)),i.push(c.r,c.g,c.b)}e.setAttribute("color",new cn(i,3)),t.add(new Ze(e,new ti({vertexColors:!0,side:ln})));let l=new Ze(new Bi(7,5),new ti({color:new Zt(16773330).multiplyScalar(5)}));l.position.set(-6,6.5,-4),l.lookAt(0,0,0),t.add(l);let h=s.fromScene(t,.04).texture;return t.traverse(d=>{d.geometry&&d.geometry.dispose(),d.material&&d.material.dispose()}),h}function Oe(){if(!sn)throw new Error("Dice3D : appeler mount() d'abord");return sn}var zf={mount:aM,unmount:Of,isSupported:lM,roll:(s,t)=>Oe().roll(s,t),remove:s=>Oe().remove(s),screenPosition:s=>Oe().screenPosition(s),setSelected:(s,t)=>Oe().setSelected(s,t),setInvalid:s=>Oe().setInvalid(s),setInteractive:s=>Oe().setInteractive(s),setZone:s=>Oe().setZone(s),onDieClick(s){return Vh.add(s),()=>Vh.delete(s)},clear:()=>Oe().clear(),grab:s=>sn?sn.grab(s):!1,moveHand:(s,t)=>{sn&&sn.moveHand(s,t)},release:(s,t)=>sn?sn.release(s,t):Promise.reject(new Error("Dice3D : appeler mount() d'abord")),cancelGrab:()=>{sn&&sn.cancelGrab()},holding:()=>!!(sn&&sn.holding()),rollTimeLeft:()=>sn?sn.rollTimeLeft():0,_test:{faces:()=>Oe().test.faces(),state:()=>Oe().test.state(),skip:()=>Oe().test.skip(),trajectory:()=>Oe().test.trajectory(),topFace:s=>Oe().test.topFace(s),looks:()=>Oe().test.looks(),marksReady:()=>Oe().test.marksReady(),marks:()=>Oe().test.marks(),glow:s=>Oe().test.glow(s),stylesReady:()=>Oe().test.stylesReady(),warmed:()=>Oe().test.warmed(),render:()=>Oe().test.render(),hand:()=>Oe().test.hand(),lastThrow:()=>Oe().test.lastThrow(),dice:()=>Oe().test.dice(),pose:s=>Oe().test.pose(s)}};window.Dice3D=zf;})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
