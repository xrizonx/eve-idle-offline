'use strict';
// Structural checks, not a full image decoder. Never infer format from a URL or header.
// Node 22.0/22.1 do not expose zlib.crc32. Keep the existing Node 22+ contract.
const nativeCRC=require('node:zlib').crc32;
let crcTable;
function crc32(bytes){if(nativeCRC)return nativeCRC(bytes);if(!crcTable){crcTable=new Uint32Array(256);for(let i=0;i<256;i++){let x=i;for(let j=0;j<8;j++)x=x&1?(x>>>1)^0xedb88320:x>>>1;crcTable[i]=x>>>0;}}let c=0xffffffff;for(const b of bytes)c=(c>>>8)^crcTable[(c^b)&255];return (c^0xffffffff)>>>0;}
const MAX_BYTES=4*1024*1024, PNG=Buffer.from([137,80,78,71,13,10,26,10]);
function inspect(bytes,expected=512,allowTrailing=false){
 if(!Buffer.isBuffer(bytes)||bytes.length<100||bytes.length>MAX_BYTES)throw Error('Invalid image byte length');
 let width,height,ext,mime,end=bytes.length;
 if(bytes.subarray(0,8).equals(PNG)){
  ext='png';mime='image/png';let p=8,hasData=false,ended=false;
  while(p+12<=bytes.length){const n=bytes.readUInt32BE(p),type=bytes.toString('ascii',p+4,p+8);if(n>bytes.length-p-12)throw Error('Truncated PNG chunk');if(p===8){if(type!=='IHDR'||n!==13)throw Error('Missing PNG IHDR');width=bytes.readUInt32BE(p+8);height=bytes.readUInt32BE(p+12);if(width!==expected||height!==expected)throw Error(`Unexpected image dimensions ${width}x${height}; expected ${expected}x${expected}`);}if(crc32(bytes.subarray(p+4,p+8+n))!==bytes.readUInt32BE(p+8+n))throw Error('Invalid PNG chunk checksum');if(type==='IDAT'&&n>0)hasData=true;p+=n+12;if(type==='IEND'){if(n!==0||(!allowTrailing&&p!==bytes.length))throw Error('Invalid PNG IEND');end=p;ended=true;break;}}
  if(!hasData||!ended)throw Error('Incomplete PNG');
 }else if(bytes[0]===255&&bytes[1]===216){
  ext='jpg';mime='image/jpeg';let p=2,scan=false;
  if(bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)throw Error('Missing JPEG end marker');
  while(p<bytes.length-2){if(bytes[p++]!==255)throw Error('Invalid JPEG marker');while(bytes[p]===255)p++;const marker=bytes[p++];if(marker===217)break;if(marker===1||(marker>=208&&marker<=215))continue;if(p+2>bytes.length)throw Error('Truncated JPEG marker');const n=bytes.readUInt16BE(p);if(n<2||p+n>bytes.length)throw Error('Invalid JPEG segment');if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){if(n<8)throw Error('Invalid JPEG frame');height=bytes.readUInt16BE(p+3);width=bytes.readUInt16BE(p+5);}if(marker===218){scan=p+n<bytes.length-2;break;}p+=n;}
  if(!scan)throw Error('Missing JPEG scan');
 }else throw Error('Unsupported image signature');
 if(width!==expected||height!==expected)throw Error(`Unexpected image dimensions ${width}x${height}; expected ${expected}x${expected}`);
 return {ext,mime,width,height,end};
}
function identify(bytes,expected=512){const {end,...format}=inspect(bytes,expected);return format;}
// Only at download time: strip bytes outside a CRC-checked, complete PNG stream.
// Cached files still require exact EOF and a matching digest.
function normalizeDownload(bytes,expected=512){const {end,...format}=inspect(bytes,expected,true);const data=end===bytes.length?bytes:bytes.subarray(0,end);identify(data,expected);return {data,format,trailingBytes:bytes.length-end};}
module.exports={identify,normalizeDownload,MAX_BYTES};
