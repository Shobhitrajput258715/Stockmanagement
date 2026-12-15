import { CommonModule } from '@angular/common';
import { Component, ChangeDetectorRef, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LogisticsService } from '../../../../core/services/logistics.service';
@Component({selector:'app-logistics-dashboard',standalone:true,imports:[CommonModule,FormsModule,RouterLink],templateUrl:'./logistics-dashboard.component.html'})
export class LogisticsDashboardComponent implements OnInit {
  private api=inject(LogisticsService); private cd=inject(ChangeDetectorRef); private route=inject(ActivatedRoute);
  operations=false; busy=false; error=''; data:Record<string,any>|null=null; filters={from:'',to:'',status:''};
  logisticsCards=[['totalOrders','Total orders'],['totalShipments','Total shipments'],['pendingShipments','Ready to dispatch'],['dispatchedShipments','Dispatched'],['inTransitShipments','In transit'],['deliveredShipments','Delivered shipments'],['delayedShipments','Delayed / overdue'],['pendingDeliveries','Pending deliveries'],['completedDeliveries','Completed deliveries'],['failedDeliveries','Failed deliveries'],['returnRequests','Return requests']];
  operationsCards=[['products','Stock records'],['totalStock','Total stock'],['reservedStock','Reserved stock'],['availableStock','Available stock'],['lowStock','Low stock items'],['pendingProcurement','Pending procurement'],['activeVendors','Active / approved vendors'],['shipments','Open shipments']];
  ngOnInit(){this.operations=!!this.route.snapshot.data['operations'];this.load();}
  load(){this.busy=true;this.error='';this.data=null;(this.operations?this.api.operations():this.api.dashboard(this.filters)).subscribe({next:r=>{this.data=r.data;this.busy=false;this.cd.markForCheck();},error:e=>{this.error=e.error?.message||'Could not load dashboard';this.busy=false;this.cd.markForCheck();}});}
  reset(){this.filters={from:'',to:'',status:''};this.load();}
  bar(key:string){return Math.min(100,100*Number(this.data?.[key]||0)/Math.max(1,Number(this.data?.['totalShipments']||0)));}
}
