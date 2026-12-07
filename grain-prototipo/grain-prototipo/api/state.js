const {defaults}=require('../server');
const posts=[['01','Luz de passagem','architecture'],['02','O silêncio do mar','sea'],['03','Fim de tarde','sunset'],['04','Distância','moon'],['05','O que permanece','forest'],['06','Lugar nenhum','window']].map(([id,caption,file])=>({id,caption,src:'/assets/'+file+'.jpg',demo:true}));
module.exports=function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Método não permitido'});}
 return res.status(200).json({profile:{...defaults},posts,readOnly:true});
};