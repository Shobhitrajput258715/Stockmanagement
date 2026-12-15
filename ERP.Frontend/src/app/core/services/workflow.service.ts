import { Injectable } from '@angular/core';
import { BaseApiService } from './base-api/base-api.service';
import { Page, Result, LogisticsRecord } from './logistics.service';
export type Department = 'sales' | 'management' | 'operations' | 'logistics';
export const DEPARTMENT_ROLES: Record<Department,string[]> = {
 sales:['SUPER_ADMIN','SALES_DIRECTOR','SALES_MANAGER','SALES_EXECUTIVE'],
 management:['SUPER_ADMIN','MANAGER'], operations:['SUPER_ADMIN','OPERATIONS_MANAGER','OPERATIONS_EXECUTIVE'],
 logistics:['SUPER_ADMIN','SCM_MANAGER','SCM_EXECUTIVE','SCM_DIRECTOR','SUPPLY_CHAIN_DIRECTOR','SUPPLY_CHAIN_EXECUTIVE']
};
export interface WorkflowDetail {order: LogisticsRecord; events: LogisticsRecord[]; allocations: LogisticsRecord[]; procurement: LogisticsRecord[]; shipments: LogisticsRecord[];}
@Injectable({providedIn:'root'})
export class WorkflowService extends BaseApiService {
 queue(department:Department,page:number){return this.http.get<Page>(`${this.API_URL}/workflow/queues/${department}`,{params:{page,limit:20}});}
 history(search:string,page:number){return this.http.get<Page>(`${this.API_URL}/searchOrders`,{params:{search,page,limit:20}});}
 detail(id:number){return this.http.get<Result<WorkflowDetail>>(`${this.API_URL}/workflow/orders/${id}`);}
 getList(path:string,params:Record<string,number>={}){return this.http.get<Result<LogisticsRecord[]>>(`${this.API_URL}/${path}`,{params});}
 post(path:string,body:unknown){return this.http.post<Result<LogisticsRecord>>(`${this.API_URL}/${path}`,body);}
 patch(path:string,body:unknown){return this.http.patch<Result<LogisticsRecord>>(`${this.API_URL}/${path}`,body);}
 remove(path:string){return this.http.delete(`${this.API_URL}/${path}`);}
}
