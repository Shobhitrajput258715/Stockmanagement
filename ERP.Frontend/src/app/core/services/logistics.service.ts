import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { BaseApiService } from './base-api/base-api.service';
export type LogisticsKind = 'orders'|'shipments'|'tracking'|'deliveries'|'returns';
export interface LogisticsRecord { id:number; [key:string]:any; }
export interface Page { data:LogisticsRecord[]; pagination:{total:number;page:number;limit:number;totalPages:number}; }
export interface Result<T> { success:boolean; data:T; }
@Injectable({providedIn:'root'})
export class LogisticsService extends BaseApiService {
  private params(values:Record<string,string|number>):HttpParams { let p=new HttpParams(); for(const [k,v] of Object.entries(values)) if(v!==''&&v!==0) p=p.set(k,String(v)); return p; }
  dashboard(filters:Record<string,string>) { return this.http.get<Result<Record<string,any>>>(`${this.API_URL}/logistics/dashboard`,{params:this.params(filters)}); }
  operations() { return this.http.get<Result<Record<string,any>>>(`${this.API_URL}/logistics/operations`); }
  list(kind:LogisticsKind,filters:Record<string,string|number>) {return this.http.get<Page>(`${this.API_URL}/logistics/records/${kind}`,{params:this.params(filters)});}
  detail(kind:LogisticsKind,id:number) {return this.http.get<Result<LogisticsRecord>>(`${this.API_URL}/logistics/records/${kind}/${id}`);}
  save(kind:LogisticsKind,body:Record<string,any>,id?:number) {
    const create={orders:'orderCreate',shipments:'createshipment',tracking:'createOrderTracking',deliveries:'createDelivery',returns:'logistics/returns'};
    const update={orders:'updateOrder',shipments:'updateshipment',tracking:'updateOrderTracking',deliveries:'updateDelivery',returns:'logistics/returns'};
    if(!id)return this.http.post<Result<LogisticsRecord>>(`${this.API_URL}/${create[kind]}`,body);
    const url=`${this.API_URL}/${update[kind]}/${id}`;
    return kind==='deliveries'||kind==='tracking' ? this.http.put<Result<LogisticsRecord>>(url,body) : this.http.patch<Result<LogisticsRecord>>(url,body);
  }
  remove(kind:Exclude<LogisticsKind,'returns'>,id:number) {const paths={orders:'deleteOrder',shipments:'deleteshipment',tracking:'deleteOrderTracking',deliveries:'deleteDelivery'};return this.http.delete(`${this.API_URL}/${paths[kind]}/${id}`);}
  confirmPod(id:number,body:FormData){return this.http.post<Result<LogisticsRecord>>(`${this.API_URL}/logistics/deliveries/${id}/pod`,body);}
  podFile(id:number,kind:'signature'|'photograph'){return this.http.get(`${this.API_URL}/logistics/deliveries/${id}/pod/${kind}`,{responseType:'blob'});}
  review(id:number,status:string){return this.http.patch<Result<LogisticsRecord>>(`${this.API_URL}/logistics/returns/${id}/review`,{status});}
}
