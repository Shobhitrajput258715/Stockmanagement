import { CommonModule } from '@angular/common';
import { Component, ChangeDetectorRef, OnInit, OnDestroy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { LogisticsKind, LogisticsRecord, LogisticsService } from '../../../core/services/logistics.service';
interface Field {key:string;label:string;type?:string;options?:string[];required?:boolean;}
const f=(key:string,label:string,type='text',required=true):Field=>({key,label,type,required});
const status=(options:string[]):Field=>({key:'status',label:'Status',options});
const fields:Record<LogisticsKind,Field[]>={
 orders:[f('customerName','Customer name'),f('phone','Phone','tel'),f('email','Email','email'),f('purchaseOrderNumber','Purchase order number'),f('orderDate','Order date','date'),f('deliveryTargetDate','Target delivery date','date'),f('termsAndNotes','Terms and notes'),f('upfrontAdvancePayment','Advance paid','checkbox',false),f('advanceAmount','Advance amount','number',false),f('depositAccount','Deposit account','text',false),f('paymentMode','Payment mode','text',false),f('paymentReference','Payment reference','text',false),status(['PENDING','CONFIRMED','DISPATCHED','CANCELLED','DELIVERED'])],
 shipments:[f('orderId','Order ID','number'),f('trackingNumber','Tracking number','text',false),f('carrier','Carrier','text',false),f('expectedDate','Expected delivery','date',false),status(['READY','DISPATCHED','IN_TRANSIT','DELAYED','DELIVERED','CANCELLED'])],
 tracking:[f('orderId','Order ID','number'),f('customer','Customer'),f('orderDate','Tracking date','date'),f('userId','Assigned user ID','number'),f('amount','Order amount','number'),status(['PENDING','CONFIRMED','READY','DISPATCHED','IN_TRANSIT','DELAYED','OUT_FOR_DELIVERY','DELIVERED','FAILED','CANCELLED'])],
 deliveries:[f('shipmentId','Shipment ID','number'),f('deliveryPerson','Delivery person'),f('deliveryPhone','Phone','tel'),f('expectedDate','Expected delivery','date',false),f('deliveryAddress','Delivery address','text',false),f('remarks','Remarks','text',false),status(['PENDING','ASSIGNED','OUT_FOR_DELIVERY','FAILED','DELIVERED'])],
 returns:[f('orderId','Order ID','number'),f('shipmentId','Shipment ID','number'),f('orderItemId','Order item ID','number'),f('quantity','Returned quantity','number'),f('reason','Reason'),f('remarks','Remarks','text',false)]};
const columns:Record<LogisticsKind,Field[]>={orders:[f('customerName','Customer'),f('purchaseOrderNumber','PO number'),f('orderDate','Order date'),f('deliveryTargetDate','Target date'),f('status','Status')],shipments:[f('orderId','Order ID'),f('trackingNumber','Tracking number'),f('carrier','Carrier'),f('expectedDate','Expected date','date'),f('status','Status')],tracking:[f('orderId','Order ID'),f('customer','Customer'),f('orderDate','Date','date'),f('amount','Amount'),f('status','Status')],deliveries:[f('shipmentId','Shipment ID'),f('deliveryPerson','Delivery person'),f('deliveryPhone','Contact'),f('expectedDate','Expected date','date'),f('status','Status')],returns:[f('orderId','Order ID'),f('shipmentId','Shipment ID'),f('quantity','Quantity'),f('reason','Reason'),f('status','Status')]};
@Component({selector:'app-logistics-workspace',standalone:true,imports:[CommonModule,FormsModule,RouterLink],templateUrl:'./logistics-workspace.component.html'})
export class LogisticsWorkspaceComponent implements OnInit,OnDestroy {
 private api=inject(LogisticsService);private route=inject(ActivatedRoute);private cd=inject(ChangeDetectorRef);private sub?:Subscription;private request?:Subscription;
 kind:LogisticsKind='orders';rows:LogisticsRecord[]=[];page=1;limit=10;total=0;pages=0;busy=false;saving=false;error='';message=''; search='';filterStatus='';from='';to='';orderId=0;shipmentId=0; mode:'list'|'create'|'edit'|'detail'|'pod'='list'; selected:LogisticsRecord|null=null; form:Record<string,any>={}; items:Record<string,any>[]=[]; originalItems=''; pod={receiverName:'',receiverPhone:'',remarks:'',confirmed:false};signature?:File;photo?:File;
 get title(){return {orders:'Order management',shipments:'Shipment management',tracking:'Order tracking',deliveries:'Delivery management',returns:'Return management'}[this.kind];}
 get cols(){return columns[this.kind];}
 get statuses(){return this.kind==='returns'?['PENDING','APPROVED','REJECTED']:fields[this.kind].find(x=>x.key==='status')?.options||[];}
 options(field:Field){
 if(field.key!=='status'||this.kind==='tracking')return field.options||[];
 if(this.mode==='create')return this.kind==='shipments'?['READY']:this.kind==='deliveries'?['PENDING','ASSIGNED']:field.options||[];
 const current=String(this.selected?.['status']||'');
 const transitions:Record<string,Record<string,string[]>>={orders:{PENDING:['CONFIRMED','CANCELLED'],CONFIRMED:['CANCELLED']},shipments:{READY:['DISPATCHED','CANCELLED'],DISPATCHED:['IN_TRANSIT','DELAYED'],IN_TRANSIT:['DELAYED'],DELAYED:['DISPATCHED','IN_TRANSIT']},deliveries:{PENDING:['ASSIGNED'],ASSIGNED:['OUT_FOR_DELIVERY','FAILED'],OUT_FOR_DELIVERY:['FAILED'],FAILED:['ASSIGNED']}};
 return [current,...(transitions[this.kind]?.[current]||[])];
 }
 get formFields(){return fields[this.kind].filter(x=>!(this.kind==='orders'&&this.mode==='create'&&x.key==='status')&&!(this.kind==='returns'&&this.mode==='edit'&&['orderId','shipmentId','orderItemId'].includes(x.key)));}
 get canReview(){return ['SUPER_ADMIN','MANAGER'].includes(localStorage.getItem('role')||'');}
 get canMutate(){return ['SUPER_ADMIN','SCM_MANAGER','SCM_DIRECTOR','SCM_EXECUTIVE','SUPPLY_CHAIN_DIRECTOR','SUPPLY_CHAIN_EXECUTIVE'].includes(localStorage.getItem('role')||'')&&!['orders','tracking'].includes(this.kind);}
 ngOnInit(){this.sub=this.route.data.subscribe(d=>{this.kind=d['kind']||'orders';this.filterStatus=d['status']||'';this.mode='list';this.message='';this.page=1;this.search='';this.orderId=0;this.shipmentId=0;this.load();});}
 ngOnDestroy(){this.sub?.unsubscribe();this.request?.unsubscribe();}
 done(){this.cd.markForCheck();}
 fail(e:any){this.error=e.error?.message||e.message||'Request failed';this.busy=false;this.saving=false;this.done();}
 load(){this.request?.unsubscribe();this.busy=true;this.error='';this.rows=[];this.request=this.api.list(this.kind,{search:this.search,status:this.filterStatus,from:this.from,to:this.to,page:this.page,limit:this.limit,orderId:this.orderId,shipmentId:this.shipmentId}).subscribe({next:r=>{this.rows=r.data;this.total=r.pagination.total;this.pages=r.pagination.totalPages;this.busy=false;this.done();},error:e=>this.fail(e)});}
 apply(){this.page=1;this.load();} reset(){this.search=this.filterStatus=this.from=this.to='';this.orderId=this.shipmentId=0;this.apply();}
 move(n:number){this.page=Math.max(1,Math.min(this.pages,this.page+n));this.load();}
 openCreate(){this.mode='create';this.selected=null;this.error='';this.message='';this.form={};for(const field of this.formFields){this.form[field.key]=(field.options?this.options(field)[0]:undefined)??(field.type==='checkbox'?false:'');} if(this.kind==='tracking')this.form['status']='PENDING';this.items=[{description:'',quantity:1,unitPrice:0}];}
 open(row:LogisticsRecord,mode:'detail'|'edit'){this.busy=true;this.error='';this.api.detail(this.kind,row.id).subscribe({next:r=>{this.selected=r.data;this.mode=mode;this.form={};for(const field of fields[this.kind]){let val=r.data[field.key];if(field.type==='date'&&val)val=String(val).slice(0,10);this.form[field.key]=val??'';}this.items=(r.data['items']||[]).map((x:any)=>({description:x.description,quantity:x.quantity,unitPrice:Number(x.unitPrice)}));this.originalItems=JSON.stringify(this.items);this.busy=false;this.done();},error:e=>this.fail(e)});}
 back(){this.mode='list';this.selected=null;this.error='';this.load();}
 addItem(){this.items.push({description:'',quantity:1,unitPrice:0});}
 save(){const body:Record<string,any>={};for(const field of this.formFields){const v=this.form[field.key];if(v===''||v===null||v===undefined)continue;if(field.key==='status'&&this.mode==='edit'&&v===this.selected?.['status'])continue;if(this.mode==='edit'&&['shipmentId','orderId'].includes(field.key)&&this.kind!=='tracking')continue;body[field.key]=field.type==='number'?Number(v):v;}
 if(this.kind==='orders'&&(this.mode==='create'||JSON.stringify(this.items)!==this.originalItems))body['items']=this.items;
 if(this.kind==='orders'&&this.mode==='edit'&&body['status']==='DELIVERED'){this.error='Complete proof of delivery to mark delivered.';return;}
 this.saving=true;this.error='';this.api.save(this.kind,body,this.mode==='edit'?this.selected?.id:undefined).subscribe({next:()=>{this.saving=false;this.message='Record saved successfully';this.back();this.done();},error:e=>this.fail(e)});}
 remove(row:LogisticsRecord){if(this.kind==='returns'||!window.confirm(`Delete record #${row.id}? This cannot be undone.`))return;this.saving=true;this.api.remove(this.kind,row.id).subscribe({next:()=>{this.saving=false;this.message='Record deleted';this.back();this.done();},error:e=>this.fail(e)});}
 openPod(row:LogisticsRecord){this.selected=row;this.mode='pod';this.pod={receiverName:'',receiverPhone:'',remarks:'',confirmed:false};this.signature=this.photo=undefined;this.error='';}
 selectFile(ev:Event,kind:'signature'|'photo'){const file=(ev.target as HTMLInputElement).files?.[0];this[kind]=undefined;if(!file)return;if(file.size>5*1024*1024||!['image/jpeg','image/png'].includes(file.type)){this.error='Choose a PNG or JPEG file up to 5 MB.';return;}this[kind]=file;this.error='';}
 savePod(){if(!this.selected||!this.signature||!this.photo||!this.pod.confirmed){this.error='Both images and delivery confirmation are required.';return;}const body=new FormData();for(const [k,v] of Object.entries(this.pod))body.append(k,String(v));body.append('signature',this.signature);body.append('photograph',this.photo);this.saving=true;this.api.confirmPod(this.selected.id,body).subscribe({next:()=>{this.saving=false;this.message='Proof saved. Delivery and shipment completed.';this.back();this.done();},error:e=>this.fail(e)});}
 download(row:LogisticsRecord,kind:'signature'|'photograph'){this.api.podFile(row.id,kind).subscribe({next:blob=>{const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`delivery-${row.id}-${kind}.${blob.type==='image/png'?'png':'jpg'}`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},error:e=>this.fail(e)});}
 review(row:LogisticsRecord,status:string){if(!window.confirm(`${status==='APPROVED'?'Approve':'Reject'} return #${row.id}?`))return;this.saving=true;this.api.review(row.id,status).subscribe({next:()=>{this.saving=false;this.message=`Return ${status.toLowerCase()}`;this.back();this.done();},error:e=>this.fail(e)});}
 entries(row:LogisticsRecord){return Object.entries(row).filter(([k,v])=>!['items','order','orderItem','proof'].includes(k)&&v!==null&&typeof v!=='object');}
}
