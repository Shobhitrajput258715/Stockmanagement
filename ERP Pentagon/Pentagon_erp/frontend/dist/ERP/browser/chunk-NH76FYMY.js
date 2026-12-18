import{a as S,b as E,d as w,e as T,f as F,g as P,i as I,j as D}from"./chunk-OJB6HHUM.js";import{a as y,b as C}from"./chunk-6CP46KRW.js";import{$b as ie,Gb as m,Ib as a,Ja as o,Kb as s,Tb as h,Va as g,X as V,Y as K,Z as J,Zb as te,_ as U,da as Y,eb as A,ec as c,fb as B,hb as Q,ia as p,ib as k,jb as G,kb as b,lb as n,mb as i,nb as u,ob as M,pb as L,qb as X,vb as Z,xb as R,xc as ne,yb as ee,zb as H,zc as v}from"./chunk-XM663X5Y.js";function re(d,r){if(d&1){let t=Z();M(0,"button",10),ee("click",function(){let l=V(t).$implicit,f=H();return K(f.selectTab(l))}),a(1),L()}if(d&2){let t=r.$implicit,e=H();m("bg-red-800",e.selectedTab()===t)("text-white",e.selectedTab()===t)("text-slate-600",e.selectedTab()!==t)("hover:bg-gray-100",e.selectedTab()!==t),o(),s(" ",t," ")}}var $=class d{tabs=["Profit & Loss","Balance Sheet","Cash Flow","Tax & GST"];selectedTab=p("Profit & Loss");tabChanged=new Y;selectTab(r){this.selectedTab.set(r),this.tabChanged.emit(r)}static \u0275fac=function(t){return new(t||d)};static \u0275cmp=g({type:d,selectors:[["app-reports-header"]],outputs:{tabChanged:"tabChanged"},decls:14,vars:0,consts:[[1,"rounded-xl","border","border-gray-200","bg-white","px-5","py-4","shadow-sm"],[1,"flex","flex-col","gap-4","lg:flex-row","lg:items-center","lg:justify-between"],[1,"flex","items-start","gap-3"],[1,"flex","h-9","w-9","items-center","justify-center","rounded-lg","bg-red-50","text-red-800"],["xmlns","http://www.w3.org/2000/svg","fill","none","viewBox","0 0 24 24","stroke","currentColor","stroke-width","2",1,"h-5","w-5"],["stroke-linecap","round","stroke-linejoin","round","d","M9 17v-6m3 6V7m3 10v-3m4 7H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v14a2 2 0 01-2 2z"],[1,"text-xl","font-bold","text-slate-900"],[1,"mt-1","text-sm","text-slate-500"],[1,"inline-flex","overflow-hidden","rounded-xl","border","border-gray-200","bg-gray-50"],[1,"px-4","py-2","text-xs","font-semibold","transition-all",3,"bg-red-800","text-white","text-slate-600","hover:bg-gray-100"],[1,"px-4","py-2","text-xs","font-semibold","transition-all",3,"click"]],template:function(t,e){t&1&&(M(0,"div",0)(1,"div",1)(2,"div",2)(3,"div",3),J(),M(4,"svg",4),X(5,"path",5),L()(),U(),M(6,"div")(7,"h1",6),a(8," Financial Statements & Compliance Reports "),L(),M(9,"p",7),a(10," Generate statutory financial reports, balance sheets, cash flow statements and taxation reports. "),L()()(),M(11,"div",8),k(12,re,2,9,"button",9,Q),L()()()),t&2&&(o(12),G(e.tabs))},dependencies:[v],encapsulation:2})};S([w,T,F,P,I,D]);var q=class d{revenue=p([{name:"Product Sales & Software Licensing",amount:58135},{name:"Professional Consulting & Implementation",amount:24915}]);expenses=p([{name:"Employee Compensation (Salaries & Benefits)",amount:745e3},{name:"Cloud Hosting (AWS)",amount:2450},{name:"Office Space Lease Rentals",amount:12e3},{name:"General Administrative Expenses",amount:3200},{name:"Depreciation & Amortization",amount:599e3},{name:"Bank Charges",amount:9650},{name:"Marketing & Advertising",amount:98e3}]);get totalRevenue(){return this.revenue().reduce((r,t)=>r+t.amount,0)}get totalExpenses(){return this.expenses().reduce((r,t)=>r+t.amount,0)}get netProfit(){return this.totalRevenue-this.totalExpenses}get profitMargin(){return this.totalRevenue<=0?0:this.netProfit/this.totalRevenue*100}formatCurrency(r){return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(r)||0)}formatCompact(r){let t=Number(r)||0,e=Math.abs(t);return e>=1e7?"\u20B9"+(t/1e7).toFixed(1)+"Cr":e>=1e5?"\u20B9"+(t/1e5).toFixed(1)+"L":e>=1e3?"\u20B9"+(t/1e3).toFixed(1)+"K":"\u20B9"+t.toFixed(0)}get revenueExpenseChart(){let r=this.totalRevenue,t=this.totalExpenses,e=this.netProfit;return{tooltip:{trigger:"axis",axisPointer:{type:"shadow"},formatter:l=>{let x=(Array.isArray(l)?l:[l])[0];if(!x)return"";let N=Number(x.value??0);return`

          <div
            style="
              font-weight:600;
              margin-bottom:6px;
            "
          >

            ${x.name}

          </div>

          <div>

            ${this.formatCurrency(N)}

          </div>

        `}},grid:{left:55,right:25,top:40,bottom:45,containLabel:!0},xAxis:{type:"category",data:["Revenue","Expenses","Net Profit / Loss"],axisTick:{show:!1},axisLine:{lineStyle:{color:"#e5e7eb"}},axisLabel:{color:"#64748b",fontSize:11}},yAxis:{type:"value",axisLabel:{color:"#64748b",fontSize:10,formatter:l=>this.formatCompact(l)},splitLine:{lineStyle:{type:"dashed",color:"#e5e7eb"}}},series:[{type:"bar",barWidth:"42%",data:[{value:r,itemStyle:{color:"#059669"}},{value:t,itemStyle:{color:"#dc2626"}},{value:e,itemStyle:{color:e>=0?"#16a34a":"#b91c1c"}}],label:{show:!0,position:"top",color:"#334155",fontWeight:600,formatter:l=>this.formatCompact(Number(l.value??0))},itemStyle:{borderRadius:[6,6,0,0]}}]}}get expenseBreakdownChart(){let r=this.expenses().map(t=>({name:t.name,value:t.amount}));return{tooltip:{trigger:"item",formatter:t=>t?`

              <div
                style="
                  font-weight:600;
                  margin-bottom:6px;
                "
              >
                ${t.name}
              </div>

              <div>

                ${this.formatCurrency(Number(t.value))}

                <span
                  style="
                    color:#64748b;
                    margin-left:4px;
                  "
                >
                  (${Number(t.percent).toFixed(1)}%)
                </span>

              </div>

            `:""},legend:{orient:"vertical",left:"0%",top:"middle",type:"scroll",itemWidth:10,itemHeight:10,textStyle:{fontSize:11,color:"#475569"}},series:[{name:"Expenses",type:"pie",radius:["52%","75%"],center:["68%","50%"],avoidLabelOverlap:!0,label:{show:!1},labelLine:{show:!1},itemStyle:{borderColor:"#ffffff",borderWidth:2},data:r}]}}exportExcel(){console.log("Export Excel")}exportPdf(){console.log("Export PDF")}static \u0275fac=function(t){return new(t||d)};static \u0275cmp=g({type:d,selectors:[["app-statement-report"]],features:[h([C({echarts:E})])],decls:57,vars:31,consts:[[1,"grid","grid-cols-1","gap-5","xl:grid-cols-2"],[1,"rounded-xl","border","border-gray-200","bg-white","p-5","shadow-sm"],[1,"mb-4","flex","items-start","justify-between","gap-4"],[1,"text-sm","font-semibold","text-slate-900"],[1,"mt-1","text-[11px]","text-slate-500"],[1,"rounded-full","bg-slate-50","px-2.5","py-1","text-[10px]","font-medium","text-slate-500"],[1,"mb-5","grid","grid-cols-1","gap-2","sm:grid-cols-3"],[1,"rounded-lg","border","border-emerald-100","bg-emerald-50/60","px-3","py-2.5"],[1,"flex","items-center","justify-between"],[1,"text-[10px]","font-semibold","uppercase","tracking-wider","text-slate-500"],[1,"text-[11px]","font-semibold","text-emerald-700"],[1,"mt-1","text-sm","font-bold","text-emerald-700"],[1,"rounded-lg","border","border-red-100","bg-red-50/60","px-3","py-2.5"],[1,"text-[11px]","font-semibold","text-red-700"],[1,"mt-1","text-sm","font-bold","text-red-700"],[1,"rounded-lg","border","px-3","py-2.5"],[1,"text-[11px]","font-semibold"],[1,"mt-1","text-sm","font-bold"],["echarts","",1,"h-[300px]","w-full",3,"options"],[1,"mt-3","flex","items-center","justify-between","border-t","border-gray-100","pt-3"],[1,"text-[10px]","text-slate-500"],[1,"text-xs","font-semibold"],[1,"rounded-full","bg-red-50","px-2.5","py-1","text-[10px]","font-medium","text-red-700"],[1,"text-xs","font-semibold","text-red-700"]],template:function(t,e){t&1&&(n(0,"div",0)(1,"div",1)(2,"div",2)(3,"div")(4,"h3",3),a(5," Financial Overview "),i(),n(6,"p",4),a(7," Revenue, expenses and net profitability "),i()(),n(8,"span",5),a(9," FY 2025\u201326 "),i()(),n(10,"div",6)(11,"div",7)(12,"div",8)(13,"span",9),a(14," Revenue "),i(),n(15,"span",10),a(16," \u2191 "),i()(),n(17,"p",11),a(18),i()(),n(19,"div",12)(20,"div",8)(21,"span",9),a(22," Expenses "),i(),n(23,"span",13),a(24," \u2193 "),i()(),n(25,"p",14),a(26),i()(),n(27,"div",15)(28,"div",8)(29,"span",9),a(30," Net Profit / Loss "),i(),n(31,"span",16),a(32," \u2197 "),i()(),n(33,"p",17),a(34),i()()(),u(35,"div",18),n(36,"div",19)(37,"span",20),a(38," Net Profit Margin "),i(),n(39,"span",21),a(40),te(41,"number"),i()()(),n(42,"div",1)(43,"div",2)(44,"div")(45,"h3",3),a(46," Expense Breakdown "),i(),n(47,"p",4),a(48," Distribution of operating expenses "),i()(),n(49,"span",22),a(50),i()(),u(51,"div",18),n(52,"div",19)(53,"span",20),a(54," Total Operating Expenses "),i(),n(55,"span",23),a(56),i()()()()),t&2&&(o(18),s(" ",e.formatCurrency(e.totalRevenue)," "),o(8),s(" ",e.formatCurrency(e.totalExpenses)," "),o(),m("border-emerald-100",e.netProfit>=0)("bg-emerald-50",e.netProfit>=0)("border-red-100",e.netProfit<0)("bg-red-50",e.netProfit<0),o(4),m("text-emerald-700",e.netProfit>=0)("text-red-700",e.netProfit<0),o(2),m("text-emerald-700",e.netProfit>=0)("text-red-700",e.netProfit<0),o(),s(" ",e.formatCurrency(e.netProfit)," "),o(),b("options",e.revenueExpenseChart),o(4),m("text-emerald-700",e.netProfit>=0)("text-red-700",e.netProfit<0),o(),s(" ",ie(41,28,e.profitMargin,"1.1-1"),"% "),o(10),s(" ",e.formatCurrency(e.totalExpenses)," "),o(),b("options",e.expenseBreakdownChart),o(5),s(" ",e.formatCurrency(e.totalExpenses)," "))},dependencies:[v,y,ne],encapsulation:2})};S([w,T,F,P,I,D]);var j=class d{assets=p([{title:"Cash & Bank",amount:485e4},{title:"Accounts Receivable",amount:162e4},{title:"Inventory",amount:238e4},{title:"Fixed Assets",amount:1245e4}]);liabilities=p([{title:"Accounts Payable",amount:174e4},{title:"Bank Loan",amount:52e5},{title:"GST Payable",amount:64e4}]);equity=p([{title:"Share Capital",amount:8e6},{title:"Retained Earnings",amount:572e4}]);totalAssets=c(()=>this.assets().reduce((r,t)=>r+t.amount,0));totalLiabilities=c(()=>this.liabilities().reduce((r,t)=>r+t.amount,0));totalEquity=c(()=>this.equity().reduce((r,t)=>r+t.amount,0));liabilitiesAndEquity=c(()=>this.totalLiabilities()+this.totalEquity());balanceDifference=c(()=>this.totalAssets()-this.liabilitiesAndEquity());isBalanced=c(()=>Math.abs(this.balanceDifference())<.01);formatCurrency(r){return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(r)||0)}formatCompact(r){let t=Number(r)||0,e=Math.abs(t);return e>=1e7?"\u20B9"+(t/1e7).toFixed(1)+"Cr":e>=1e5?"\u20B9"+(t/1e5).toFixed(1)+"L":e>=1e3?"\u20B9"+(t/1e3).toFixed(1)+"K":"\u20B9"+t.toFixed(0)}get balanceComparisonChart(){let r=this.totalAssets(),t=this.totalLiabilities(),e=this.totalEquity();return{tooltip:{trigger:"axis",axisPointer:{type:"shadow"},formatter:l=>{let x=(Array.isArray(l)?l:[l])[0];return x?`

            <div
              style="
                font-weight:600;
                margin-bottom:6px;
              "
            >

              ${x.name}

            </div>

            <div>

              ${this.formatCurrency(Number(x.value??0))}

            </div>

          `:""}},grid:{left:55,right:25,top:35,bottom:45,containLabel:!0},xAxis:{type:"category",data:["Total Assets","Liabilities","Equity"],axisTick:{show:!1},axisLine:{lineStyle:{color:"#e5e7eb"}},axisLabel:{color:"#64748b",fontSize:11}},yAxis:{type:"value",axisLabel:{color:"#64748b",fontSize:10,formatter:l=>this.formatCompact(l)},splitLine:{lineStyle:{type:"dashed",color:"#e5e7eb"}}},series:[{type:"bar",barWidth:"42%",data:[{value:r,itemStyle:{color:"#16a34a"}},{value:t,itemStyle:{color:"#dc2626"}},{value:e,itemStyle:{color:"#2563eb"}}],label:{show:!0,position:"top",color:"#334155",fontWeight:600,formatter:l=>this.formatCompact(Number(l.value??0))},itemStyle:{borderRadius:[6,6,0,0]}}]}}get assetsBreakdownChart(){let r=this.assets().map(t=>({name:t.title,value:t.amount}));return{tooltip:{trigger:"item",formatter:t=>t?`

              <div
                style="
                  font-weight:600;
                  margin-bottom:6px;
                "
              >

                ${t.name}

              </div>

              <div>

                ${this.formatCurrency(Number(t.value??0))}

                <span
                  style="
                    color:#64748b;
                    margin-left:4px;
                  "
                >

                  (${Number(t.percent??0).toFixed(1)}%)

                </span>

              </div>

            `:""},legend:{orient:"vertical",left:"0%",top:"middle",type:"scroll",itemWidth:10,itemHeight:10,textStyle:{fontSize:11,color:"#475569"}},series:[{name:"Assets",type:"pie",radius:["52%","75%"],center:["68%","50%"],avoidLabelOverlap:!0,label:{show:!1},labelLine:{show:!1},itemStyle:{borderColor:"#ffffff",borderWidth:2},data:r}]}}get liabilitiesEquityChart(){let r=[...this.liabilities().map(t=>({name:t.title,value:t.amount})),...this.equity().map(t=>({name:t.title,value:t.amount}))];return{tooltip:{trigger:"item",formatter:t=>t?`

              <div
                style="
                  font-weight:600;
                  margin-bottom:6px;
                "
              >

                ${t.name}

              </div>

              <div>

                ${this.formatCurrency(Number(t.value??0))}

                <span
                  style="
                    color:#64748b;
                    margin-left:4px;
                  "
                >

                  (${Number(t.percent??0).toFixed(1)}%)

                </span>

              </div>

            `:""},legend:{orient:"vertical",left:"0%",top:"middle",type:"scroll",itemWidth:10,itemHeight:10,textStyle:{fontSize:11,color:"#475569"}},series:[{name:"Liabilities & Equity",type:"pie",radius:["52%","75%"],center:["68%","50%"],avoidLabelOverlap:!0,label:{show:!1},labelLine:{show:!1},itemStyle:{borderColor:"#ffffff",borderWidth:2},data:r}]}}static \u0275fac=function(t){return new(t||d)};static \u0275cmp=g({type:d,selectors:[["app-balance-sheet"]],features:[h([C({echarts:E})])],decls:93,vars:34,consts:[[1,"space-y-5"],[1,"rounded-xl","border","border-gray-200","bg-white","p-5","shadow-sm"],[1,"flex","flex-col","gap-4","md:flex-row","md:items-center","md:justify-between"],[1,"flex","items-center","gap-3"],[1,"flex","h-10","w-10","items-center","justify-center","rounded-lg","bg-blue-50","text-blue-700"],[1,"text-lg","font-semibold","text-slate-900"],[1,"mt-1","text-xs","text-slate-500"],[1,"flex","items-center","gap-2"],[1,"h-2","w-2","rounded-full"],[1,"text-xs","font-semibold"],[1,"grid","grid-cols-1","gap-4","md:grid-cols-3"],[1,"rounded-xl","border","border-emerald-200","bg-white","p-4","shadow-sm"],[1,"flex","items-center","justify-between"],[1,"text-[11px]","font-semibold","uppercase","tracking-wider","text-slate-500"],[1,"mt-2","text-xl","font-bold","text-emerald-700"],[1,"flex","h-10","w-10","items-center","justify-center","rounded-lg","bg-emerald-50","text-emerald-700"],[1,"mt-2","text-[11px]","text-slate-400"],[1,"rounded-xl","border","border-red-200","bg-white","p-4","shadow-sm"],[1,"mt-2","text-xl","font-bold","text-red-700"],[1,"flex","h-10","w-10","items-center","justify-center","rounded-lg","bg-red-50","text-red-700"],[1,"rounded-xl","border","border-blue-200","bg-white","p-4","shadow-sm"],[1,"mt-2","text-xl","font-bold","text-blue-700"],[1,"mb-4"],[1,"text-sm","font-semibold","text-slate-900"],[1,"mt-1","text-[11px]","text-slate-500"],["echarts","",1,"h-[340px]","w-full",3,"options"],[1,"grid","grid-cols-1","gap-5","xl:grid-cols-2"],[1,"rounded-xl","border","px-5","py-4"],[1,"flex","h-10","w-10","items-center","justify-center","rounded-lg","text-white"],[1,"font-semibold","text-slate-900"],[1,"text-xs","text-slate-500"],[1,"text-right"],[1,"mt-1","text-xl","font-bold"],[1,"rounded-xl","border","border-gray-200","bg-slate-50","px-5","py-4"],[1,"font-semibold","text-slate-700"],[1,"text-xl","font-bold","text-slate-900"]],template:function(t,e){t&1&&(n(0,"div",0)(1,"div",1)(2,"div",2)(3,"div")(4,"div",3)(5,"div",4),a(6," \u20B9 "),i(),n(7,"div")(8,"h2",5),a(9," Balance Sheet "),i(),n(10,"p",6),a(11," Statement of Assets, Liabilities & Equity "),i()()()(),n(12,"div",7),u(13,"span",8),n(14,"span",9),a(15),i()()()(),n(16,"div",10)(17,"div",11)(18,"div",12)(19,"div")(20,"p",13),a(21," Total Assets "),i(),n(22,"p",14),a(23),i()(),n(24,"div",15),a(25," \u2191 "),i()(),n(26,"p",16),a(27," Current & non-current assets "),i()(),n(28,"div",17)(29,"div",12)(30,"div")(31,"p",13),a(32," Total Liabilities "),i(),n(33,"p",18),a(34),i()(),n(35,"div",19),a(36," \u2193 "),i()(),n(37,"p",16),a(38," Outstanding obligations "),i()(),n(39,"div",20)(40,"div",12)(41,"div")(42,"p",13),a(43," Total Equity "),i(),n(44,"p",21),a(45),i()(),n(46,"div",4),a(47," \u2197 "),i()(),n(48,"p",16),a(49," Shareholder's equity "),i()()(),n(50,"div",1)(51,"div",22)(52,"h3",23),a(53," Balance Sheet Overview "),i(),n(54,"p",24),a(55," Assets compared with liabilities and shareholder's equity "),i()(),u(56,"div",25),i(),n(57,"div",26)(58,"div",1)(59,"div",22)(60,"h3",23),a(61," Assets Breakdown "),i(),n(62,"p",24),a(63," Distribution of total assets "),i()(),u(64,"div",25),i(),n(65,"div",1)(66,"div",22)(67,"h3",23),a(68," Liabilities & Equity "),i(),n(69,"p",24),a(70," Composition of total funding "),i()(),u(71,"div",25),i()(),n(72,"div",27)(73,"div",2)(74,"div",3)(75,"div",28),a(76),i(),n(77,"div")(78,"h3",29),a(79," Balance Check "),i(),n(80,"p",30),a(81," Assets = Liabilities + Equity "),i()()(),n(82,"div",31)(83,"p",13),a(84," Difference "),i(),n(85,"p",32),a(86),i()()()(),n(87,"div",33)(88,"div",12)(89,"span",34),a(90," Liabilities + Equity "),i(),n(91,"span",35),a(92),i()()()()),t&2&&(o(13),m("bg-emerald-500",e.isBalanced())("bg-red-500",!e.isBalanced()),o(),m("text-emerald-700",e.isBalanced())("text-red-700",!e.isBalanced()),o(),s(" ",e.isBalanced()?"Balanced":"Unbalanced"," "),o(8),s(" ",e.formatCurrency(e.totalAssets())," "),o(11),s(" ",e.formatCurrency(e.totalLiabilities())," "),o(11),s(" ",e.formatCurrency(e.totalEquity())," "),o(11),b("options",e.balanceComparisonChart),o(8),b("options",e.assetsBreakdownChart),o(7),b("options",e.liabilitiesEquityChart),o(),m("border-emerald-200",e.isBalanced())("bg-emerald-50",e.isBalanced())("border-red-200",!e.isBalanced())("bg-red-50",!e.isBalanced()),o(3),m("bg-emerald-700",e.isBalanced())("bg-red-700",!e.isBalanced()),o(),s(" ",e.isBalanced()?"\u2713":"!"," "),o(9),m("text-emerald-700",e.isBalanced())("text-red-700",!e.isBalanced()),o(),s(" ",e.formatCurrency(e.balanceDifference())," "),o(6),s(" ",e.formatCurrency(e.liabilitiesAndEquity())," "))},dependencies:[v,y],encapsulation:2})};S([w,T,F,P,I,D]);var W=class d{operatingActivities=p([{title:"Cash Received from Customers",amount:185e4},{title:"Employee & Salary Payments",amount:-745e3},{title:"Cloud & Infrastructure",amount:-125e3},{title:"Office & Administrative",amount:-85e3},{title:"Taxes & Other Payments",amount:-95e3}]);investingActivities=p([{title:"Purchase of Fixed Assets",amount:-68e4},{title:"Purchase of Equipment",amount:-125e3},{title:"Sale of Investments",amount:85e3}]);financingActivities=p([{title:"Bank Loan Received",amount:12e5},{title:"Loan Repayment",amount:-35e4},{title:"Dividend Paid",amount:-125e3}]);openingCash=p(245e4);operatingTotal=c(()=>this.operatingActivities().reduce((r,t)=>r+t.amount,0));investingTotal=c(()=>this.investingActivities().reduce((r,t)=>r+t.amount,0));financingTotal=c(()=>this.financingActivities().reduce((r,t)=>r+t.amount,0));netCashFlow=c(()=>this.operatingTotal()+this.investingTotal()+this.financingTotal());closingCash=c(()=>this.openingCash()+this.netCashFlow());formatCurrency(r){return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(r)||0)}formatCompact(r){let t=Number(r)||0,e=Math.abs(t);return e>=1e7?"\u20B9"+(t/1e7).toFixed(1)+"Cr":e>=1e5?"\u20B9"+(t/1e5).toFixed(1)+"L":e>=1e3?"\u20B9"+(t/1e3).toFixed(1)+"K":"\u20B9"+t.toFixed(0)}get cashFlowActivityChart(){let r=this.operatingTotal(),t=this.investingTotal(),e=this.financingTotal();return{tooltip:{trigger:"axis",axisPointer:{type:"shadow"},formatter:l=>{let x=(Array.isArray(l)?l:[l])[0];if(!x)return"";let N=Number(x.value??0);return`

            <div
              style="
                font-weight:600;
                margin-bottom:6px;
              "
            >

              ${x.name}

            </div>

            <div>

              ${this.formatCurrency(N)}

            </div>

          `}},grid:{left:55,right:25,top:35,bottom:45,containLabel:!0},xAxis:{type:"category",data:["Operating","Investing","Financing"],axisTick:{show:!1},axisLine:{lineStyle:{color:"#e5e7eb"}},axisLabel:{color:"#64748b",fontSize:11}},yAxis:{type:"value",axisLabel:{color:"#64748b",fontSize:10,formatter:l=>this.formatCompact(l)},splitLine:{lineStyle:{type:"dashed",color:"#e5e7eb"}}},series:[{type:"bar",barWidth:"42%",data:[{value:r,itemStyle:{color:r>=0?"#16a34a":"#dc2626"}},{value:t,itemStyle:{color:t>=0?"#d97706":"#dc2626"}},{value:e,itemStyle:{color:e>=0?"#2563eb":"#dc2626"}}],label:{show:!0,position:"top",color:"#334155",fontWeight:600,formatter:l=>this.formatCompact(Number(l.value??0))},itemStyle:{borderRadius:[6,6,0,0]}}]}}get cashFlowCompositionChart(){let r=[{name:"Operating",value:Math.abs(this.operatingTotal())},{name:"Investing",value:Math.abs(this.investingTotal())},{name:"Financing",value:Math.abs(this.financingTotal())}];return{tooltip:{trigger:"item",formatter:t=>t?`

              <div
                style="
                  font-weight:600;
                  margin-bottom:6px;
                "
              >

                ${t.name}

              </div>


              <div>

                ${this.formatCurrency(Number(t.value??0))}

                <span
                  style="
                    color:#64748b;
                    margin-left:4px;
                  "
                >

                  (${Number(t.percent??0).toFixed(1)}%)

                </span>

              </div>

            `:""},legend:{orient:"vertical",left:"0%",top:"middle",itemWidth:10,itemHeight:10,textStyle:{fontSize:11,color:"#475569"}},series:[{name:"Cash Flow",type:"pie",radius:["52%","75%"],center:["68%","50%"],avoidLabelOverlap:!0,label:{show:!1},labelLine:{show:!1},itemStyle:{borderColor:"#ffffff",borderWidth:2},data:r}]}}exportExcel(){console.log("Export Excel")}exportPdf(){console.log("Export PDF")}static \u0275fac=function(t){return new(t||d)};static \u0275cmp=g({type:d,selectors:[["app-cash-flow"]],features:[h([C({echarts:E})])],decls:97,vars:53,consts:[[1,"space-y-5"],[1,"rounded-xl","border","border-gray-200","bg-white","p-5","shadow-sm"],[1,"flex","flex-col","gap-4","md:flex-row","md:items-center","md:justify-between"],[1,"flex","items-center","gap-3"],[1,"flex","h-10","w-10","items-center","justify-center","rounded-lg","bg-cyan-50","text-cyan-700"],[1,"text-lg","font-semibold","text-slate-900"],[1,"mt-1","text-xs","text-slate-500"],[1,"flex","items-center","gap-2"],["type","button",1,"rounded-lg","border","border-gray-300","bg-white","px-3","py-2","text-xs","font-semibold","text-slate-700","transition","hover:bg-gray-50",3,"click"],["type","button",1,"rounded-lg","bg-slate-800","px-3","py-2","text-xs","font-semibold","text-white","transition","hover:bg-slate-900",3,"click"],[1,"grid","grid-cols-1","gap-4","md:grid-cols-3"],[1,"rounded-xl","border","border-emerald-200","bg-white","p-4","shadow-sm"],[1,"flex","items-center","justify-between"],[1,"text-[11px]","font-semibold","uppercase","tracking-wider","text-slate-500"],[1,"mt-2","text-xl","font-bold"],[1,"flex","h-10","w-10","items-center","justify-center","rounded-lg"],[1,"mt-2","text-[11px]","text-slate-400"],[1,"rounded-xl","border","border-amber-200","bg-white","p-4","shadow-sm"],[1,"rounded-xl","border","border-blue-200","bg-white","p-4","shadow-sm"],[1,"flex","h-10","w-10","items-center","justify-center","rounded-lg","bg-blue-50","text-blue-700"],[1,"grid","grid-cols-1","gap-5","xl:grid-cols-2"],[1,"mb-4"],[1,"text-sm","font-semibold","text-slate-900"],[1,"mt-1","text-[11px]","text-slate-500"],["echarts","",1,"h-[340px]","w-full",3,"options"],[1,"rounded-xl","border","px-5","py-4"],[1,"flex","h-10","w-10","items-center","justify-center","rounded-lg","text-white"],[1,"font-semibold","text-slate-900"],[1,"text-xs","text-slate-500"],[1,"text-2xl","font-bold","md:text-3xl"],[1,"grid","grid-cols-1","gap-4","md:grid-cols-2"],[1,"mt-2","text-2xl","font-bold","text-slate-900"],[1,"flex","h-10","w-10","items-center","justify-center","rounded-lg","bg-slate-100","text-slate-600"],[1,"rounded-xl","border","border-cyan-200","bg-white","p-5","shadow-sm"],[1,"mt-2","text-2xl","font-bold","text-cyan-700"]],template:function(t,e){t&1&&(n(0,"div",0)(1,"div",1)(2,"div",2)(3,"div")(4,"div",3)(5,"div",4),a(6," \u20B9 "),i(),n(7,"div")(8,"h2",5),a(9," Cash Flow Statement "),i(),n(10,"p",6),a(11," Operating, Investing & Financing Cash Activities "),i()()()(),n(12,"div",7)(13,"button",8),R("click",function(){return e.exportExcel()}),a(14," Export Excel "),i(),n(15,"button",9),R("click",function(){return e.exportPdf()}),a(16," Export PDF "),i()()()(),n(17,"div",10)(18,"div",11)(19,"div",12)(20,"div")(21,"p",13),a(22," Operating Cash Flow "),i(),n(23,"p",14),a(24),i()(),n(25,"div",15),a(26," \u2191 "),i()(),n(27,"p",16),a(28," Cash generated from operations "),i()(),n(29,"div",17)(30,"div",12)(31,"div")(32,"p",13),a(33," Investing Cash Flow "),i(),n(34,"p",14),a(35),i()(),n(36,"div",15),a(37," \u2193 "),i()(),n(38,"p",16),a(39," Investments & asset purchases "),i()(),n(40,"div",18)(41,"div",12)(42,"div")(43,"p",13),a(44," Financing Cash Flow "),i(),n(45,"p",14),a(46),i()(),n(47,"div",19),a(48," \u2197 "),i()(),n(49,"p",16),a(50," Loans, repayments & dividends "),i()()(),n(51,"div",20)(52,"div",1)(53,"div",21)(54,"h3",22),a(55," Cash Flow by Activity "),i(),n(56,"p",23),a(57," Net cash generated or used by each activity "),i()(),u(58,"div",24),i(),n(59,"div",1)(60,"div",21)(61,"h3",22),a(62," Cash Flow Composition "),i(),n(63,"p",23),a(64," Relative contribution of each cash flow activity "),i()(),u(65,"div",24),i()(),n(66,"div",25)(67,"div",2)(68,"div",3)(69,"div",26),a(70),i(),n(71,"div")(72,"h3",27),a(73," NET CASH FLOW "),i(),n(74,"p",28),a(75," Operating + Investing + Financing "),i()()(),n(76,"div",29),a(77),i()()(),n(78,"div",30)(79,"div",1)(80,"div",12)(81,"div")(82,"p",13),a(83," Opening Cash Balance "),i(),n(84,"p",31),a(85),i()(),n(86,"div",32),a(87," \u20B9 "),i()()(),n(88,"div",33)(89,"div",12)(90,"div")(91,"p",13),a(92," Closing Cash Balance "),i(),n(93,"p",34),a(94),i()(),n(95,"div",4),a(96," \u2713 "),i()()()()()),t&2&&(o(23),m("text-emerald-700",e.operatingTotal()>=0)("text-red-700",e.operatingTotal()<0),o(),s(" ",e.formatCurrency(e.operatingTotal())," "),o(),m("bg-emerald-50",e.operatingTotal()>=0)("text-emerald-700",e.operatingTotal()>=0)("bg-red-50",e.operatingTotal()<0)("text-red-700",e.operatingTotal()<0),o(9),m("text-emerald-700",e.investingTotal()>=0)("text-red-700",e.investingTotal()<0),o(),s(" ",e.formatCurrency(e.investingTotal())," "),o(),m("bg-emerald-50",e.investingTotal()>=0)("text-emerald-700",e.investingTotal()>=0)("bg-red-50",e.investingTotal()<0)("text-red-700",e.investingTotal()<0),o(9),m("text-emerald-700",e.financingTotal()>=0)("text-red-700",e.financingTotal()<0),o(),s(" ",e.formatCurrency(e.financingTotal())," "),o(12),b("options",e.cashFlowActivityChart),o(7),b("options",e.cashFlowCompositionChart),o(),m("border-emerald-200",e.netCashFlow()>=0)("bg-emerald-50",e.netCashFlow()>=0)("border-red-200",e.netCashFlow()<0)("bg-red-50",e.netCashFlow()<0),o(3),m("bg-emerald-700",e.netCashFlow()>=0)("bg-red-700",e.netCashFlow()<0),o(),s(" ",e.netCashFlow()>=0?"\u2191":"\u2193"," "),o(6),m("text-emerald-700",e.netCashFlow()>=0)("text-red-700",e.netCashFlow()<0),o(),s(" ",e.formatCurrency(e.netCashFlow())," "),o(8),s(" ",e.formatCurrency(e.openingCash())," "),o(9),s(" ",e.formatCurrency(e.closingCash())," "))},dependencies:[v,y],encapsulation:2})};var oe=(d,r)=>r.name;function le(d,r){if(d&1&&(n(0,"div",36)(1,"div",37)(2,"span",38),a(3),i(),n(4,"span",39),a(5),i()(),n(6,"div",40)(7,"span",41),a(8," Due Date "),i(),n(9,"span",42),a(10),i()()()),d&2){let t=r.$implicit;o(3),s(" ",t.name," "),o(),m("bg-green-100",t.status==="Filed")("text-green-700",t.status==="Filed")("bg-red-100",t.status==="Pending")("text-red-700",t.status==="Pending"),o(),s(" ",t.status," "),o(5),s(" ",t.dueDate," ")}}S([w,T,F,P,I,D]);var z=class d{gstSummary=p([{title:"GST Collected (Output GST)",amount:1865e3},{title:"GST Paid (Input GST)",amount:121e4}]);taxSummary=p([{title:"TDS Deducted",amount:245e3},{title:"Advance Tax Paid",amount:41e4},{title:"Professional Tax",amount:85e3}]);filingStatus=p([{name:"GSTR-1",dueDate:"10 Aug 2026",status:"Filed"},{name:"GSTR-3B",dueDate:"20 Aug 2026",status:"Pending"},{name:"TDS Return",dueDate:"31 Jul 2026",status:"Filed"}]);gstPayable=c(()=>{let r=this.gstSummary();return(r[0]?.amount??0)-(r[1]?.amount??0)});totalTaxes=c(()=>this.taxSummary().reduce((r,t)=>r+t.amount,0));filedCount=c(()=>this.filingStatus().filter(r=>r.status==="Filed").length);pendingCount=c(()=>this.filingStatus().filter(r=>r.status==="Pending").length);formatCurrency(r){return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(r)||0)}formatCompact(r){let t=Number(r)||0,e=Math.abs(t);return e>=1e7?"\u20B9"+(t/1e7).toFixed(1)+"Cr":e>=1e5?"\u20B9"+(t/1e5).toFixed(1)+"L":e>=1e3?"\u20B9"+(t/1e3).toFixed(1)+"K":"\u20B9"+t.toFixed(0)}get gstChart(){let r=this.gstSummary(),t=r[0]?.amount??0,e=r[1]?.amount??0,l=this.gstPayable();return{tooltip:{trigger:"axis",axisPointer:{type:"shadow"},formatter:f=>{let N=(Array.isArray(f)?f:[f])[0];return N?`

            <div
              style="
                font-weight:600;
                margin-bottom:6px;
              "
            >

              ${N.name}

            </div>

            <div>

              ${this.formatCurrency(Number(N.value??0))}

            </div>

          `:""}},grid:{left:55,right:20,top:35,bottom:40,containLabel:!0},xAxis:{type:"category",data:["Output GST","Input GST","GST Payable"],axisTick:{show:!1},axisLabel:{color:"#64748b",fontSize:10},axisLine:{lineStyle:{color:"#e5e7eb"}}},yAxis:{type:"value",axisLabel:{color:"#64748b",fontSize:10,formatter:f=>this.formatCompact(f)},splitLine:{lineStyle:{type:"dashed",color:"#e5e7eb"}}},series:[{type:"bar",barWidth:"45%",data:[{value:t,itemStyle:{color:"#059669"}},{value:e,itemStyle:{color:"#2563eb"}},{value:l,itemStyle:{color:l>0?"#dc2626":"#16a34a"}}],label:{show:!0,position:"top",color:"#334155",fontWeight:600,formatter:f=>this.formatCompact(Number(f.value??0))},itemStyle:{borderRadius:[6,6,0,0]}}]}}get taxChart(){let r=this.taxSummary().map(t=>({name:t.title,value:t.amount}));return{tooltip:{trigger:"axis",axisPointer:{type:"shadow"},formatter:t=>{let l=(Array.isArray(t)?t:[t])[0];return l?`

            <div
              style="
                font-weight:600;
                margin-bottom:6px;
              "
            >

              ${l.name}

            </div>

            <div>

              ${this.formatCurrency(Number(l.value??0))}

            </div>

          `:""}},grid:{left:55,right:20,top:35,bottom:50,containLabel:!0},xAxis:{type:"category",data:r.map(t=>t.name.replace("Advance Tax Paid","Advance Tax").replace("Professional Tax","Professional Tax")),axisTick:{show:!1},axisLabel:{color:"#64748b",fontSize:10,interval:0},axisLine:{lineStyle:{color:"#e5e7eb"}}},yAxis:{type:"value",axisLabel:{color:"#64748b",fontSize:10,formatter:t=>this.formatCompact(t)},splitLine:{lineStyle:{type:"dashed",color:"#e5e7eb"}}},series:[{type:"bar",barWidth:"45%",data:r.map(t=>({value:t.value,itemStyle:{color:"#2563eb"}})),label:{show:!0,position:"top",color:"#334155",fontWeight:600,formatter:t=>this.formatCompact(Number(t.value??0))},itemStyle:{borderRadius:[6,6,0,0]}}]}}get complianceChart(){return{tooltip:{trigger:"item",formatter:r=>Array.isArray(r)?"":`

            <div
              style="
                font-weight:600;
                margin-bottom:5px;
              "
            >

              ${r.name}

            </div>

            <div>

              ${r.value} Filing(s)
              (${r.percent}%)

            </div>

          `},legend:{bottom:0,left:"center",itemWidth:10,itemHeight:10,textStyle:{fontSize:11,color:"#475569"}},series:[{name:"Compliance",type:"pie",radius:["50%","72%"],center:["50%","45%"],avoidLabelOverlap:!0,label:{show:!0,position:"center",formatter:()=>`{value|${this.filedCount()} Filed}
{pending|${this.pendingCount()} Pending}`,rich:{value:{fontSize:18,fontWeight:700,color:"#16a34a"},pending:{fontSize:11,color:"#64748b",lineHeight:20}}},labelLine:{show:!1},itemStyle:{borderColor:"#ffffff",borderWidth:3},data:[{name:"Filed",value:this.filedCount(),itemStyle:{color:"#16a34a"}},{name:"Pending",value:this.pendingCount(),itemStyle:{color:"#dc2626"}}]}]}}exportExcel(){console.log("Export Excel")}exportPdf(){console.log("Export PDF")}static \u0275fac=function(t){return new(t||d)};static \u0275cmp=g({type:d,selectors:[["app-tax-gst"]],features:[h([C({echarts:E})])],decls:85,vars:15,consts:[[1,"space-y-5"],[1,"rounded-xl","border","border-gray-200","bg-white","p-5","shadow-sm"],[1,"flex","flex-col","gap-4","md:flex-row","md:items-center","md:justify-between"],[1,"flex","items-center","gap-3"],[1,"flex","h-10","w-10","items-center","justify-center","rounded-lg","bg-emerald-50","text-lg","font-bold","text-emerald-700"],[1,"text-base","font-semibold","text-slate-900"],[1,"mt-1","text-xs","text-slate-500"],[1,"flex","items-center","gap-6"],[1,"text-[10px]","font-semibold","uppercase","tracking-wider","text-slate-400"],[1,"mt-1","text-lg","font-bold"],[1,"mt-1","text-lg","font-bold","text-blue-700"],[1,"grid","grid-cols-1","gap-5","xl:grid-cols-3"],[1,"rounded-xl","border","border-gray-200","bg-white","p-5","shadow-sm","xl:col-span-1"],[1,"mb-3"],[1,"text-sm","font-semibold","text-slate-900"],[1,"mt-1","text-[11px]","text-slate-500"],["echarts","",1,"h-[320px]","w-full",3,"options"],[1,"grid","grid-cols-2","gap-3"],[1,"rounded-lg","border","border-emerald-100","bg-emerald-50","p-3"],[1,"text-[10px]","font-semibold","uppercase","text-emerald-700"],[1,"mt-1","text-sm","font-bold","text-slate-800"],[1,"rounded-lg","border","border-blue-100","bg-blue-50","p-3"],[1,"text-[10px]","font-semibold","uppercase","text-blue-700"],[1,"rounded-lg","border","border-blue-100","bg-blue-50","px-4","py-3"],[1,"flex","items-center","justify-between"],[1,"text-xs","font-semibold","text-slate-700"],[1,"text-base","font-bold","text-blue-700"],[1,"rounded-lg","border","border-green-100","bg-green-50","p-3"],[1,"text-[10px]","font-semibold","uppercase","text-green-700"],[1,"mt-1","text-xl","font-bold","text-green-700"],[1,"rounded-lg","border","border-red-100","bg-red-50","p-3"],[1,"text-[10px]","font-semibold","uppercase","text-red-700"],[1,"mt-1","text-xl","font-bold","text-red-700"],[1,"mb-4","flex","items-center","justify-between"],[1,"rounded-full","bg-slate-100","px-3","py-1","text-[10px]","font-semibold","text-slate-600"],[1,"grid","grid-cols-1","gap-3","md:grid-cols-3"],[1,"rounded-lg","border","border-gray-200","bg-slate-50","p-4"],[1,"flex","items-center","justify-between","gap-3"],[1,"text-sm","font-semibold","text-slate-800"],[1,"rounded-full","px-2","py-1","text-[10px]","font-semibold"],[1,"mt-3","flex","items-center","justify-between"],[1,"text-[11px]","text-slate-500"],[1,"text-xs","font-medium","text-slate-700"]],template:function(t,e){if(t&1&&(n(0,"div",0)(1,"div",1)(2,"div",2)(3,"div")(4,"div",3)(5,"div",4),a(6," \u20B9 "),i(),n(7,"div")(8,"h2",5),a(9," Tax & GST Summary "),i(),n(10,"p",6),a(11," GST liability, statutory taxes and filing compliance "),i()()()(),n(12,"div",7)(13,"div")(14,"p",8),a(15," GST Payable "),i(),n(16,"p",9),a(17),i()(),n(18,"div")(19,"p",8),a(20," Total Taxes "),i(),n(21,"p",10),a(22),i()()()()(),n(23,"div",11)(24,"div",12)(25,"div",13)(26,"h3",14),a(27," GST Summary "),i(),n(28,"p",15),a(29," Output GST vs Input GST vs payable "),i()(),u(30,"div",16),n(31,"div",17)(32,"div",18)(33,"p",19),a(34," Output GST "),i(),n(35,"p",20),a(36),i()(),n(37,"div",21)(38,"p",22),a(39," Input GST "),i(),n(40,"p",20),a(41),i()()()(),n(42,"div",12)(43,"div",13)(44,"h3",14),a(45," Tax Summary "),i(),n(46,"p",15),a(47," Statutory tax distribution "),i()(),u(48,"div",16),n(49,"div",23)(50,"div",24)(51,"span",25),a(52," Total Taxes "),i(),n(53,"span",26),a(54),i()()()(),n(55,"div",12)(56,"div",13)(57,"h3",14),a(58," Compliance Status "),i(),n(59,"p",15),a(60," Filing completion overview "),i()(),u(61,"div",16),n(62,"div",17)(63,"div",27)(64,"p",28),a(65," Filed "),i(),n(66,"p",29),a(67),i()(),n(68,"div",30)(69,"p",31),a(70," Pending "),i(),n(71,"p",32),a(72),i()()()()(),n(73,"div",1)(74,"div",33)(75,"div")(76,"h3",14),a(77," Filing Details "),i(),n(78,"p",15),a(79," Current statutory filing status "),i()(),n(80,"span",34),a(81),i()(),n(82,"div",35),k(83,le,11,11,"div",36,oe),i()()()),t&2){let l,f;o(16),m("text-red-700",e.gstPayable()>0)("text-green-700",e.gstPayable()<=0),o(),s(" ",e.formatCurrency(e.gstPayable())," "),o(5),s(" ",e.formatCurrency(e.totalTaxes())," "),o(8),b("options",e.gstChart),o(6),s(" ",e.formatCurrency(((l=e.gstSummary()[0])==null?null:l.amount)??0)," "),o(5),s(" ",e.formatCurrency(((f=e.gstSummary()[1])==null?null:f.amount)??0)," "),o(7),b("options",e.taxChart),o(6),s(" ",e.formatCurrency(e.totalTaxes())," "),o(7),b("options",e.complianceChart),o(6),s(" ",e.filedCount()," "),o(5),s(" ",e.pendingCount()," "),o(9),s(" ",e.filingStatus().length," Filings "),o(2),G(e.filingStatus())}},dependencies:[v,y],encapsulation:2})};function se(d,r){d&1&&u(0,"app-statement-report")}function de(d,r){d&1&&u(0,"app-balance-sheet")}function me(d,r){d&1&&u(0,"app-cash-flow")}function pe(d,r){d&1&&u(0,"app-tax-gst")}var ae=class d{selectedTab=p("Profit & Loss");showExportModal=!1;showEmailModal=!1;changeTab(r){this.selectedTab.set(r)}openExportModal(){this.showExportModal=!0}closeExportModal(){this.showExportModal=!1}openEmailModal(){this.showEmailModal=!0}closeEmailModal(){this.showEmailModal=!1}exportReport(r){console.log("Export Report",r),this.closeExportModal()}sendReport(r){console.log("Email Report",r),this.closeEmailModal()}printReport(){console.log("Print Report")}downloadReport(){console.log("Download Report")}static \u0275fac=function(t){return new(t||d)};static \u0275cmp=g({type:d,selectors:[["app-reports-dashboard"]],decls:5,vars:4,consts:[[3,"tabChanged"]],template:function(t,e){t&1&&(n(0,"app-reports-header",0),R("tabChanged",function(f){return e.changeTab(f)}),i(),A(1,se,1,0,"app-statement-report"),A(2,de,1,0,"app-balance-sheet"),A(3,me,1,0,"app-cash-flow"),A(4,pe,1,0,"app-tax-gst")),t&2&&(o(),B(e.selectedTab()==="Profit & Loss"?1:-1),o(),B(e.selectedTab()==="Balance Sheet"?2:-1),o(),B(e.selectedTab()==="Cash Flow"?3:-1),o(),B(e.selectedTab()==="Tax & GST"?4:-1))},dependencies:[v,$,q,j,W,z],encapsulation:2})};export{ae as ReportsDashboardComponent};
