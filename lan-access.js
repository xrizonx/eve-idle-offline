'use strict';
const os=require('node:os'),crypto=require('node:crypto'),net=require('node:net');
const ipv4=n=>typeof n==='string'?n.replace(/^::ffff:/i,''):'';
const numeric=n=>net.isIP(n)===4?n.split('.').reduce((a,b)=>(a*256+Number(b))>>>0,0):null;
const privateIP=n=>net.isIP(n)===4&&(/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/).test(n);
function create({enabled=false,port,interfaces=os.networkInterfaces(),selected=process.env.EVE_IDLE_LAN_IP,secret=crypto.randomBytes(16).toString('hex'),username='pilot',requireLoopbackAuth=false}={}){
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT must be an integer from 1 to 65535');
 const addresses=enabled?Object.values(interfaces).flat().filter(i=>i&&i.family==='IPv4'&&!i.internal&&privateIP(i.address)&&numeric(i.netmask)!==null&&numeric(i.netmask)!==0&&(!selected||i.address===selected)):[];
 if(enabled&&!addresses.length)throw Error('LAN mode requires a private IPv4 interface. Check Wi-Fi/Ethernet or EVE_IDLE_LAN_IP.');
 const auth=Buffer.from('Basic '+Buffer.from(username+':'+secret).toString('base64'));
 function network(req){const remote=ipv4(req.socket.remoteAddress),local=ipv4(req.socket.localAddress),host=req.headers.host;
  const loopback=remote==='127.0.0.1'&&local==='127.0.0.1'&&['localhost:'+port,'127.0.0.1:'+port].includes(host);
  if(loopback)return {allowed:true,origin:'http://'+host,loopback:true};
  const i=addresses.find(i=>i.address===local&&host===i.address+':'+port&&privateIP(remote)&&(numeric(remote)&numeric(i.netmask))===(numeric(i.address)&numeric(i.netmask)));
  if(!i)return {allowed:false,status:403};
  return {allowed:true,origin:'http://'+host,loopback:false};
 }
 function check(req){const access=network(req);if(!access.allowed)return access;if(access.loopback&&(!enabled||!requireLoopbackAuth))return access;
  const received=Buffer.from(typeof req.headers.authorization==='string'?req.headers.authorization:'');
  if(received.length!==auth.length||!crypto.timingSafeEqual(received,auth))return {allowed:false,status:401};
  return access;
 }
 return {enabled,bind:enabled?'0.0.0.0':'127.0.0.1',username,urls:addresses.map(i=>'http://'+i.address+':'+port),secret,check,network};
}
module.exports={create,privateIP};
