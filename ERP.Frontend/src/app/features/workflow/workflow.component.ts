import { CommonModule } from '@angular/common';
import { Component, ChangeDetectorRef, OnInit, inject, DestroyRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, finalize, switchMap, of } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Department, WorkflowDetail, WorkflowService } from '../../core/services/workflow.service';
import { LogisticsRecord, LogisticsService } from '../../core/services/logistics.service';

interface DraftItem {description:string;quantity:number;unitPrice:number;}
const emptyDraft=()=>({customerName:'',phone:'',email:'',purchaseOrderNumber:'',orderDate:new Date().toISOString().slice(0,10),deliveryTargetDate:'',upfrontAdvancePayment:false,advanceAmount:0,depositAccount:'',paymentMode:'',paymentReference:'',termsAndNotes:'',items:[{description:'',quantity:1,unitPrice:0}] as DraftItem[]});
@Component({selector:'app-department-workflow',standalone:true,imports:[CommonModule,FormsModule,RouterLink],templateUrl:'./workflow.component.html',styleUrl:'./workflow.component.css'})
export class WorkflowComponent implements OnInit {
 private api=inject(WorkflowService);private logistics=inject(LogisticsService);private cd=inject(ChangeDetectorRef);private destroy=inject(DestroyRef);private route=inject(ActivatedRoute);
 department:Department=this.route.snapshot.data['department'];role=localStorage.getItem('role')||'';
 title={sales:'Sales order desk',management:'Management approval desk',operations:'Operations dashboard',logistics:'Logistics dashboard'}[this.department];
 stages=['DRAFT','MANAGEMENT_REVIEW','OPERATIONS_PENDING','PREPARING','QUALITY_CHECKED','PACKED','LOGISTICS_READY','SHIPMENT_READY','IN_DELIVERY','COMPLETED'];
 rows:LogisticsRecord[]=[]; detail:WorkflowDetail|null=null; products:LogisticsRecord[]=[];inventory:LogisticsRecord[]=[];pending:LogisticsRecord[]=[];
 page=1;pages=0;total=0;search='';tab:'queue'|'history'='queue';busy=false;error='';message='';note='';commercial=false;payment=false;creating=false;editingId?:number;draft=emptyDraft();mapping:Record<number,number>={}; procurement={productId:0,quantity:1};stock={productId:0,delta:0,note:''};stockPage=1;procPage=1;
 shipmentForm={carrier:'',trackingNumber:'',expectedDate:''};deliveryForm={deliveryPerson:'',deliveryPhone:'',deliveryAddress:'',expectedDate:''};pod={receiverName:'',receiverPhone:'',confirmed:false,remarks:''};signature?:File;photograph?:File;
 get order(){return this.detail?.order;} get stage(){return String(this.order?.['workflowStage']||'');} get activeShipment(){return this.detail?.shipments.find(s=>s['status']!=='CANCELLED');} get delivery():LogisticsRecord|undefined{return this.activeShipment?.['delivery']||undefined;}
 get items():LogisticsRecord[]{return this.order?.['items']||[];} get canAdjust(){return ['SUPER_ADMIN','OPERATIONS_MANAGER'].includes(this.role);}
 get stageIndex(){return this.stages.indexOf(this.stage);} get totalValue(){return this.items.reduce((sum,i)=>sum+Number(i['unitPrice'])*Number(i['quantity']),0);}
 label(v:unknown){return String(v??'').replaceAll('_',' ');}
 ngOnInit(){this.load();}
 private errorText(e:any):string {return e?.error?.message||e?.error?.detail||e?.message||'Request failed. Please try again.';}
 private run<T>(request:Observable<T>,next:(value:T)=>void){if(this.busy)return;this.busy=true;this.error='';request.pipe(takeUntilDestroyed(this.destroy),finalize(()=>{this.busy=false;this.cd.markForCheck();})).subscribe({next,error:e=>{this.error=this.errorText(e);this.cd.markForCheck();}});}
 private fetchRows(){return this.tab==='queue'?this.api.queue(this.department,this.page):this.api.history(this.search.trim(),this.page);}
 private setRows(r:{data:LogisticsRecord[];pagination:{total:number;totalPages:number}}){this.rows=r.data;this.total=r.pagination.total;this.pages=r.pagination.totalPages;}
 load(){this.run(this.fetchRows(),r=>this.setRows(r));}
 changeTab(tab:'queue'|'history'){this.tab=tab;this.page=1;this.detail=null;this.creating=false;this.load();}
 move(n:number){this.page=Math.max(1,this.page+n);this.load();}
 open(id:number){this.run(this.api.detail(id),r=>{this.creating=false;this.setDetail(r.data);});}
 private setDetail(d:WorkflowDetail){this.detail=d;this.note='';this.commercial=false;this.payment=false;this.mapping={};this.signature=this.photograph=undefined;this.pod={receiverName:'',receiverPhone:'',confirmed:false,remarks:''};this.shipmentForm={carrier:'',trackingNumber:'',expectedDate:''};this.deliveryForm={deliveryPerson:'',deliveryPhone:'',deliveryAddress:'',expectedDate:''};}
 close(){this.detail=null;this.creating=false;this.load();}
 // Refresh order and queue after every successful transition, preserving the same order ID.
 mutate(request:Observable<unknown>,message:string,id=this.order?.id){this.message='';this.run(request.pipe(switchMap(()=>{this.message=message;return id?this.api.detail(id):of(null);}),switchMap(r=>{if(r)this.setDetail(r.data);return this.fetchRows();})),r=>this.setRows(r));}
 action(path:string,body:unknown={note:this.note}){if(!this.order)return;this.mutate(this.api.post(`workflow/orders/${this.order.id}/${path}`,body),'Workflow updated successfully.');}
 cancel(){if(this.note.trim().length<3){this.error='Enter a cancellation reason.';return;}if(window.confirm('Cancel this order? Reserved stock will be released if applicable.'))this.action('cancel');}
 startDraft(edit=false){this.editingId=edit?this.order?.id:undefined;const o=edit?this.order:undefined;this.draft=emptyDraft();if(o){this.draft={customerName:o['customerName'],phone:o['phone'],email:o['email'],purchaseOrderNumber:o['purchaseOrderNumber'],orderDate:String(o['orderDate']).slice(0,10),deliveryTargetDate:String(o['deliveryTargetDate']).slice(0,10),upfrontAdvancePayment:!!o['upfrontAdvancePayment'],advanceAmount:Number(o['advanceAmount']||0),depositAccount:o['depositAccount']||'',paymentMode:o['paymentMode']||'',paymentReference:o['paymentReference']||'',termsAndNotes:o['termsAndNotes']||'',items:this.items.map(i=>({description:i['description'],quantity:i['quantity'],unitPrice:Number(i['unitPrice'])}))};}this.creating=true;}
 addItem(){this.draft.items.push({description:'',quantity:1,unitPrice:0});}
 saveDraft(){if(this.draft.deliveryTargetDate<this.draft.orderDate){this.error='Delivery target cannot precede the order date.';return;}if(this.draft.items.some(i=>!i.description.trim()||!Number.isInteger(i.quantity)||i.quantity<1||i.unitPrice<0)){this.error='Enter valid order items.';return;}const request=this.editingId?this.api.patch(`updateOrder/${this.editingId}`,this.draft):this.api.post('orderCreate',this.draft);this.run(request.pipe(switchMap(r=>{this.creating=false;this.message='Draft saved.';return this.api.detail(r.data.id);}),switchMap(r=>{this.setDetail(r.data);return this.fetchRows();})),r=>this.setRows(r));}
 deleteDraft(){if(!this.order||!window.confirm('Permanently delete this draft?'))return;const id=this.order.id;this.run(this.api.remove(`deleteOrder/${id}`).pipe(switchMap(()=>{this.detail=null;this.message='Draft deleted.';return this.fetchRows();})),r=>this.setRows(r));}
 loadProducts(){this.run(this.api.getList('fetchProducts'),r=>this.products=r.data);}
 loadInventory(page=1){this.run(this.api.getList('workflow/inventory',{page,limit:50}),r=>{this.stockPage=page;this.inventory=r.data;});}
 loadProcurement(page=1){this.run(this.api.getList('workflow/procurement/pending',{page,limit:20}),r=>{this.procPage=page;this.pending=r.data;});}
 reserve(){const items=this.items.map(i=>({orderItemId:i.id,productId:Number(this.mapping[i.id])}));if(items.some(i=>!Number.isInteger(i.productId)||i.productId<1)){this.error='Select a product for every order item.';return;}this.action('reserve-stock',{items});}
 adjust(){if(!this.stock.productId||!Number.isInteger(this.stock.delta)||!this.stock.delta||this.stock.note.trim().length<3){this.error='Select a product, nonzero whole-number adjustment and reason.';return;}this.run(this.api.post(`workflow/inventory/${this.stock.productId}/adjust`,{delta:this.stock.delta,note:this.stock.note}).pipe(switchMap(()=>this.api.getList('workflow/inventory',{page:this.stockPage,limit:50}))),r=>{this.inventory=r.data;this.message='Stock adjusted.';});}
 requestProcurement(){if(!this.procurement.productId||!Number.isInteger(this.procurement.quantity)||this.procurement.quantity<1){this.error='Select product and positive whole quantity.';return;}this.action('procurement',{...this.procurement,note:this.note});}
 reviewProcurement(p:LogisticsRecord,status:string){this.action(`procurement/${p.id}/review`,{status,note:this.note});}
 createShipment(){if(!this.order)return;const {expectedDate,...rest}=this.shipmentForm;this.mutate(this.api.post('createshipment',{...rest,orderId:this.order.id,...(expectedDate?{expectedDate}:{})}),'Shipment created.');}
 shipmentStatus(status:string){if(!this.activeShipment)return;if(!window.confirm(`Set shipment to ${this.label(status)}?`))return;this.mutate(this.api.patch(`updateshipment/${this.activeShipment.id}`,{status}),'Shipment updated.');}
 createDelivery(){if(!this.activeShipment)return;const {expectedDate,...rest}=this.deliveryForm;this.mutate(this.api.post('createDelivery',{...rest,shipmentId:this.activeShipment.id,status:'ASSIGNED',...(expectedDate?{expectedDate}:{})}),'Delivery assigned.');}
 deliveryStatus(status:string){if(!this.delivery)return;this.mutate(this.api.patch(`updateDeliveryStatus/${this.delivery.id}`,{status}),'Delivery updated.');}
 file(e:Event,kind:'signature'|'photograph'){const file=(e.target as HTMLInputElement).files?.[0];this[kind]=undefined;if(!file)return;if(!['image/jpeg','image/png'].includes(file.type)||file.size>5*1024*1024){this.error='Select a JPEG or PNG up to 5 MB.';return;}this[kind]=file;this.error='';}
 complete(){if(!this.delivery||!this.signature||!this.photograph||!this.pod.confirmed)return;const data=new FormData();for(const [k,v] of Object.entries(this.pod))data.append(k,String(v));data.append('signature',this.signature);data.append('photograph',this.photograph);if(window.confirm('Confirm delivery and complete this order?'))this.mutate(this.logistics.confirmPod(this.delivery.id,data),'Proof saved. Order completed.');}
}
