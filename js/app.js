// логика страниц, фильтры каталога, графики, сравнение и калькулятор
import {loadData, factorLabels, factorDetails, formatScore, reportCountryUrl, countryLabel, countryAnnualRows, getFactorRange, normalizeContribution} from "./data.js";
import {$, text, make, makeLink, emptyInto, setStatus, initModal, initNavigation, countryCard, openDetails, openInfo} from "./ui.js";
import {initWorldMap} from "./world-map.js?v=map-ru-2";
initNavigation();initModal();
const page=location.pathname.split("/").pop()||"index.html";
const palette=["#C15C44","#3D405B","#2C7E66","#AF8C3A","#8070B0","#1B7992"];
const chartInstances=new Map();
let chartModule=null;
async function draw(canvasId,config){
 const element=document.getElementById(canvasId);if(!element)return;
 try {
   if(!chartModule)chartModule=import("https://cdn.jsdelivr.net/npm/chart.js@4.4.7/auto/+esm").then(m=>m.default).catch(e=>{chartModule=null;throw e;});
   const Chart=await chartModule;
   if(canvasId==="compare-chart" && !$("#compare-table tbody"))return;
   chartInstances.get(canvasId)?.destroy();
   chartInstances.set(canvasId,new Chart(element,config));
 } catch(e){element.replaceWith(make("p","empty-state","График не удалось загрузить. Проверьте интернет-соединение и доступность Chart.js."));console.error("Chart.js:",e);}
}
const axisDefaults={grid:{color:"#E9E8E2"},ticks:{color:"#3D405B"}};
function chartConfig(type,datasets,labels=[],opts={}){
 return {type,data:{labels,datasets},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:"nearest",intersect:false},plugins:{legend:{labels:{color:"#3D405B",usePointStyle:true}}},scales:{x:{...axisDefaults},y:{...axisDefaults,beginAtZero:false,min:opts.yMin??undefined,max:opts.yMax??undefined}}}};
}
function fillSelect(select,arr,placeholder=null){
 if(!select)return;const old=select.value;select.replaceChildren();
 if(placeholder!==null){const op=make("option",null,placeholder);op.value="";select.append(op);}
 for(const c of arr){const opt=make("option",null,c.nameRu||c.name);opt.value=c.name;select.append(opt);}
 if([...select.options].some(o=>o.value===old))select.value=old;
}
function introError(id,e){setStatus(id,"Не удалось получить данные: "+e.message,true);console.error(e);}
function historicalDescription(name, rows) {
 const points = rows.filter(r => Number.isFinite(r.score));
 const first = points[0], last = points.at(-1);
 const observation = !first ? "Для этой территории в ряду нет числовых оценок жизни." :
  points.length === 1 ?
   `Единственное наблюдение относится к ${first.year} году. Средняя оценка жизни составила ${formatScore(first.score)} балла из десяти. По одной точке нельзя судить о росте или снижении показателя.` :
   `Доступно годовых оценок: ${points.length}. Первая относится к ${first.year} году, последняя — к ${last.year} году. За эти годы средняя оценка жизни находилась в пределах от ${formatScore(Math.min(...points.map(p => p.score)))} до ${formatScore(Math.max(...points.map(p => p.score)))} балла.`;
 return `${historicalNames[name] || name} — данные за годы проведения опросов. ${observation} Участники опроса оценивали свою жизнь по шкале от нуля до десяти, где десять соответствует лучшей возможной жизни. Среднее значение показывает, как ответили участники опроса в конкретном году. В рейтинге World Happiness Report 2024 эта территория отдельно не представлена. Поэтому в карточке отсутствуют место в рейтинге и числовые значения вкладов факторов. Пропуск в таблице означает, что сведений за выбранный период нет. При сравнении стран выберите год, за который у обеих стран есть наблюдения. Если годы опросов различаются, разница между оценками может отражать и изменение условий жизни со временем.`;
}

const historicalNames = {
  "Angola": "Ангола",
  "Belarus": "Беларусь",
  "Belize": "Белиз",
  "Bhutan": "Бутан",
  "Burundi": "Бурунди",
  "Central African Republic": "Центральноафриканская Республика",
  "Cuba": "Куба",
  "Djibouti": "Джибути",
  "Guyana": "Гайана",
  "Haiti": "Гаити",
  "Maldives": "Мальдивы",
  "Oman": "Оман",
  "Qatar": "Катар",
  "Rwanda": "Руанда",
  "Somalia": "Сомали",
  "Somaliland region": "Регион Сомалиленд",
  "South Sudan": "Южный Судан",
  "Sudan": "Судан",
  "Suriname": "Суринам",
  "Syria": "Сирия",
  "Trinidad and Tobago": "Тринидад и Тобаго",
  "Turkmenistan": "Туркменистан"
};
async function renderIndex(){
 try{
 const [data,ranking]=await Promise.all([loadData("countries"),loadData("ranking")]);
 const names=Object.fromEntries(data.countries.map(x=>[x.name,x.nameRu]));
 const years=Object.keys(ranking.years).map(Number).sort((a,b)=>b-a);
 const select=$("#year-select");for(const y of years){const opt=make("option",null,y===2024?"2024 — опубликованный рейтинг":String(y)+" — годовые данные");opt.value=y;select.append(opt);}
 select.value="2024";
 const leader=ranking.years["2024"]?.entries?.[0];
 const leaderData=data.countries.find(c=>c.name===leader?.name);
 if(leader && leaderData){
  text("#hero-leader-name",leaderData.nameRu||leaderData.name);
  text("#hero-leader-score",formatScore(leader.score));
 }
 function drawRanking(){
 const r=ranking.years[select.value];if(!r)return;
 $("#ranking-top").replaceChildren();$("#ranking-bottom").replaceChildren();
 const top=r.entries.slice(0,5),bottom=r.entries.slice(-5).reverse();
 function row(item){const li=make("li");const a=makeLink(reportCountryUrl(item.name),names[item.name]||historicalNames[item.name]||item.name);const val=make("strong",null,formatScore(item.score));li.append(a,val);return li;}
 top.forEach(x=>$("#ranking-top").append(row(x)));
 bottom.forEach(x=>$("#ranking-bottom").append(row(x)));
 text("#ranking-count",r.label+" · Стран в наблюдении: "+r.count);
 const alert=$("#ranking-warning");
 const limited=r.kind==="annual-recomputed"&&r.count<50;
 alert.hidden=!limited;
 alert.textContent=limited
  ?"Внимание: в "+r.year+" году доступны оценки только "+r.count+" стран. Небольшой охват делает такой пересчитанный рейтинг неполным: отсутствие страны в списке не означает низкий показатель."
  :"";
 setStatus("ranking-status",r.kind==="published-report"?"Опубликованное значение: многолетнее среднее по отчёту 2024.":"Исторический рейтинг пересчитан по годовому показателю, не является опубликованным рейтингом WHR.");
 }
 select.addEventListener("change",drawRanking);drawRanking();
 void initWorldMap(data.countries, historicalNames);
 }catch(e){introError("ranking-status",e);}
}
async function renderCatalog() {
  const grid = $("#countries-grid"), table = $("#countries-table"), pages = $("#pagination");
  const region = $("#region-select"), search = $("#search-input"), heroSearch = $("#hero-country-search");
  const sort = $("#sort-select"), year = $("#catalog-year"), view = $("#catalog-view");
  try {
    const [data, ranking] = await Promise.all([loadData("countries"), loadData("ranking")]);
    const directory = new Map(data.countries.map(c => [c.name, c]));
    const regions = new Map(data.countries.map(c => [c.region, c.regionRu]));
    for (const [key, name] of [...regions].sort((a,b) => a[1].localeCompare(b[1],"ru"))) {
      region.add(new Option(name,key));
    }
    const unknown = new Option("Регион не указан", "unknown");
    region.add(unknown);
    for (const y of Object.keys(ranking.years).sort().reverse()) {
      year.add(new Option(y === "2024" ? "Отчёт 2024" : y + " год", y));
    }
    const format = c => c.nameRu || c.name;
    let current = 1;
    function render() {
      const period = ranking.years[year.value];
      const annual = period.kind === "annual-recomputed";
      const query = search.value.trim().toLocaleLowerCase("ru");
      const rows = period.entries.map(row => {
        const info = directory.get(row.name);
        return {...row, nameRu:info?.nameRu || historicalNames[row.name] || row.name,
          region:info?.region || "unknown", regionRu:info?.regionRu || "Регион не указан"};
      });
      unknown.disabled = !rows.some(c => c.region === "unknown");
      if (unknown.disabled && region.value === "unknown") region.value = "";
      const matches = rows.filter(c => (!region.value || c.region === region.value) &&
        (c.nameRu+" "+c.name).toLocaleLowerCase("ru").includes(query));
      const order = {
        "name":(a,b) => format(a).localeCompare(format(b),"ru"),
        "score-asc":(a,b) => a.score-b.score,
        "score-desc":(a,b) => b.score-a.score,
        "rank":(a,b) => a.rank-b.rank
      };
      matches.sort(order[sort.value]);
      const maxPage = Math.max(1,Math.ceil(matches.length/12));
      current = Math.min(current,maxPage);
      const slice = matches.slice((current-1)*12,current*12);
      const label = annual ? year.value+" год. Места пересчитаны по годовым значениям" : "Отчёт 2024. Средние оценки за 2021–2023 годы";
      const warning = annual && period.count < 50 ? " Малый охват, всего "+period.count+" стран." : "";
      const notice = !matches.length ? " Измените запрос или регион." : "";
      setStatus("catalog-status", label+". Найдено "+matches.length+" из "+period.count+"."+warning+notice);
      grid.replaceChildren();
      table.replaceChildren();
      grid.hidden = view.value === "table";
      table.hidden = !grid.hidden || !slice.length;
      if (!grid.hidden) {
        for (const c of slice) grid.append(countryCard(c,reportCountryUrl(c.name)));
      } else if (slice.length) {
        const caption = table.createCaption();
        caption.textContent = label;
        const head = table.createTHead().insertRow();
        const titles = ["Место", "Страна", "Регион", "Оценка жизни (0–10)"];
        for (const title of titles) {
          const th = make("th",null,title);
          th.scope = "col";
          head.append(th);
        }
        const body = table.createTBody();
        for (const c of slice) {
          const row = body.insertRow();
          const link = makeLink(reportCountryUrl(c.name),format(c));
          const values = [c.rank,link,c.regionRu,formatScore(c.score)];
          values.forEach((value,i) => {
            const cell = row.insertCell();
            cell.dataset.label = titles[i];
            cell.append(value);
          });
        }
      }
      pages.replaceChildren();
      if (maxPage < 2) return;
      function button(label, target, disabled = false, active = false) {
        const b = make("button",null,label);
        b.type = "button";
        b.disabled = disabled;
        b.setAttribute("aria-label",label === "←" ? "Предыдущая страница" : label === "→" ? "Следующая страница" : "Страница "+target);
        if (active) b.setAttribute("aria-current","page");
        b.addEventListener("click", () => {
          current = target;
          render();
          $("#catalog-status").focus({preventScroll:true});
          $("#catalog-status").scrollIntoView({block:"start"});
        });
        pages.append(b);
      }
      button("←",current-1,current===1);
      for (let i=1; i<=maxPage; i++) {
        if (i===1 || i===maxPage || Math.abs(i-current)<=1) button(String(i),i,false,i===current);
      }
      button("→",current+1,current===maxPage);
    }
    for (const field of [search,heroSearch,region,sort,year,view]) {
      const typing = field===search || field===heroSearch;
      field.addEventListener(typing ? "input":"change", () => {
        if (typing) search.value = heroSearch.value = field.value;
        if (field!==view) current = 1;
        render();
      });
    }
    render();
  } catch (error) {introError("catalog-status",error);}
}
function favoritesRead(){try{return JSON.parse(localStorage.getItem("whr-favorites")||"[]").filter(x=>typeof x==="string").slice(0,5);}catch{return [];}}
function favoritesWrite(arr){try{localStorage.setItem("whr-favorites",JSON.stringify(arr));return true;}catch{return false;}}
function renderBar(container, label,value,range){
 const row=make("div","factor-row"),name=make("strong",null,label),track=make("div","factor-track"),fill=make("div","factor-fill");
 const pct=normalizeContribution(value,range);fill.style.width=(pct===null?0:pct*100)+"%";
 track.append(fill);const amount=make("span",null,formatScore(value));row.append(name,track,amount);container.append(row);
}
async function renderCountry(){
 try{
 const [{countries},annual]=await Promise.all([loadData("countries"),loadData("happiness")]);
 const name=new URLSearchParams(location.search).get("name");
 if(!name){setStatus("country-status","Не указана страна в адресе. Выберите страну в каталоге.",true);return;}
 const country=countries.find(c=>c.name===name);
 const rows=countryAnnualRows(name,annual.records);
 if(!country&&!rows.length){setStatus("country-status","Страна не найдена в выбранном наборе. Откройте каталог.",true);return;}
 text("#country-title",country?.nameRu||historicalNames[name]||name);document.title=(country?.nameRu||historicalNames[name]||name)+" — Атлас благополучия";
 text("#country-subtitle","Отчёт 2024 и годовые наблюдения "+(rows.length?rows[0].year+"–"+rows.at(-1).year:"не представлены")+"; показатели рассчитываются по разным методикам.");
 text("#country-score",formatScore(country?.score));text("#country-rank",country?.rank?"№ "+country.rank:"нет данных");
 text("#country-hero-score",formatScore(country?.score));text("#country-hero-rank",country?.rank?"№ "+country.rank:"нет данных");
 setStatus("country-status",country?"Показаны опубликованный срез и отдельно годовой ряд.":"Страна доступна в истории, но отсутствует в рейтинге 2024.");
 if(rows.length){
  const years=[...new Set(rows.map(x=>x.year))].sort((a,b)=>a-b);
  const lookup=new Map(rows.map(x=>[x.year,x.score]));
  const scores=years.map(y=>lookup.get(y));
  const config=chartConfig("line",[{label:"Годовая оценка жизни",data:scores,borderColor:palette[0],backgroundColor:palette[0]+"33",pointRadius:3,tension:.22,spanGaps:false}],years,{yMin:0,yMax:10});
  draw("history-chart",config);
  const valid=rows.filter(r=>typeof r.score==="number");
  if(valid.length>=2){const first=valid[0],last=valid.at(-1);const delta=last.score-first.score;
  text("#history-note",`В ${first.year} году годовая оценка жизни составляла ${formatScore(first.score)}, а в ${last.year} году — ${formatScore(last.score)} по шкале от 0 до 10. Изменение между доступными крайними точками: ${delta>=0?"+":""}${formatScore(delta)} балла. Этот результат относится только к представленному ряду годовых наблюдений и не объясняет причин изменения. Срез рейтинга 2024 намеренно не добавлен в график.`);}
  else text("#history-note",`По стране «${country?.nameRu||historicalNames[name]||name}» доступно только одно годовое наблюдение с числовой оценкой жизни. В ${valid[0].year} году она составила ${formatScore(valid[0].score)} балла из 10. Рассчитать динамику по одной точке нельзя. Отсутствующие наблюдения не заменяются нулём и не используются для предполагаемого тренда. Показатель опубликованного рейтинга 2024 года имеет другую методику и не подставляется в исторический ряд.`);
 } else text("#history-note",`По стране «${country?.nameRu||historicalNames[name]||name}» в выбранном историческом наборе нет годовых наблюдений. Поэтому линия динамики не формируется, а пропуски не подменяются нулевыми значениями. Если страна включена в опубликованный рейтинг 2024 года, её оценку можно изучить отдельно, но нельзя считать её наблюдением за отдельный 2024 год. Отсутствие временного ряда не свидетельствует ни об улучшении, ни об ухудшении благополучия. Для временного сравнения следует выбрать страну с доступными годовыми оценками.`);
 const bars=$("#factor-scales");bars.replaceChildren();
 for(const [key,label] of Object.entries(factorLabels))renderBar(bars,label,country?.contributions?.[key],getFactorRange(countries,key));
 text("#country-description",country?
 `В отчёте 2024 года ${country.nameRu} занимает ${country.rank}-е место среди ${countries.length} стран, а опубликованная оценка жизни составляет ${formatScore(country.score)} балла по шкале от 0 до 10. Эта величина относится к многолетнему периоду расчёта отчёта. Шкалы факторов показывают вклады в объясняющую модель, а не исходные показатели в денежных единицах или годах. Годовые точки на соседнем графике отображают самостоятельные наблюдения, поэтому их нельзя механически приравнивать к отчётному рейтингу. Наличие статистической связи между двумя величинами само по себе не устанавливает причинность. Чтобы прочитать график, найдите год первого наблюдения и проследите, как менялась оценка к концу ряда. Сопоставьте её со шкалой от нуля до десяти. При отсутствии данных за отдельные годы вывод относится только к тем датам, когда проводились опросы.`:
 historicalDescription(name, rows));
 const details=$("#country-more");
 details.hidden=false;
 details.addEventListener("click",()=>{
   const place=country ? "Место в отчёте 2024 года — "+country.rank+" из "+countries.length+". Оценка жизни — "+formatScore(country.score)+" из 10. Регион — "+country.regionRu+"." : "В отчёте 2024 года нет данных об этой стране.";
   const observation=rows.length ? " Число годовых наблюдений — "+rows.length+". Последняя оценка за "+rows.at(-1).year+" год — "+formatScore(rows.at(-1).score)+" из 10." : " Годовых наблюдений нет.";
   openDetails(country?.nameRu||historicalNames[name]||name,place+observation,details);
 });
 const nearby=$("#nearby-countries");if(country){const idx=countries.findIndex(c=>c.name===name);const neighbours=countries.slice(Math.max(0,idx-1),idx+3).filter(c=>c.name!==name).slice(0,3);neighbours.forEach(c=>nearby.append(countryCard(c,reportCountryUrl(c.name))));}
 const button=$("#favorite-button");function drawFav(){const selected=favoritesRead().includes(name);button.textContent=selected?"★ Удалить из избранного":"☆ Добавить в избранное";button.setAttribute("aria-pressed",String(selected));}
 button.addEventListener("click",()=>{const arr=favoritesRead();const has=arr.includes(name);if(!has&&arr.length>=5){alert("Можно сохранить не более пяти стран. Удалите одну из избранного.");return;}
 const updated=has?arr.filter(x=>x!==name):[...arr,name];if(!favoritesWrite(updated))alert("Браузер запретил сохранение данных.");drawFav();});drawFav();
 }catch(e){introError("country-status",e);}
}
function describeSharedYear(years, datasets) {
  const common = years.map((_, i) => i).filter(i => datasets.every(series => Number.isFinite(series.data[i])));
  if (!common.length) {
    return "За 2005–2023 годы нет ни одного года с оценками сразу для всех выбранных стран. Отдельные точки показывают только имеющиеся наблюдения. Сравнить баллы за один и тот же год для этой группы нельзя. Попробуйте оставить две страны или выберите другую пару с пересекающимися рядами.";
  }
  const i = common.at(-1);
  const scores = datasets.map(s => s.data[i]);
  const values = datasets.map(s => s.label + " — " + formatScore(s.data[i])).join(", ");
  const spread = Math.max(...scores) - Math.min(...scores);
  return `Последний общий год наблюдений — ${years[i]}. Средние оценки жизни в баллах по шкале от нуля до десяти составили ${values}. Разность максимальной и минимальной оценок равна ${formatScore(spread)} балла. Для сопоставления использованы годовые ответы жителей. В таблице ниже приведены вклады факторов за период отчёта 2024 года.`;
}

async function renderCompare(){
 try{
 const [d,h]=await Promise.all([loadData("countries"),loadData("happiness")]);
 const countries=d.countries,selects=[$("#compare-one"),$("#compare-two"),$("#compare-three")];
 selects.forEach((el,i)=>{fillSelect(el,countries,i===2?"Не выбирать третью страну":null);});
 selects[0].value="Finland";selects[1].value="Moldova";selects[2].value="";
 const keys=Object.keys(factorLabels);
 const help=$("#compare-factor");
 keys.forEach(key=>help.add(new Option(factorLabels[key],key)));
 $("#compare-explain").addEventListener("click",e=>openInfo(help.value,e.currentTarget));
 function render(){
  const chosen=selects.map(el=>el.value).filter(Boolean);
  if(new Set(chosen).size!==chosen.length){setStatus("compare-status","Выберите разные страны для сравнения.",true);$("#compare-table").replaceChildren();$("#compare-links").replaceChildren();text("#comparison-year","");text("#compare-summary","В сравнении обнаружены повторяющиеся страны. График и сводные значения не используются для вывода до выбора разных государств. Измените повторяющийся пункт: одно и то же государство не может считаться двумя независимыми объектами сравнения. После выбора разных стран будет построена годовая динамика, а отдельно — таблица вкладов факторов за 2024 год. Пока различия между странами не вычисляются и не интерпретируются.");chartInstances.get("compare-chart")?.destroy();chartInstances.delete("compare-chart");return;}
  setStatus("compare-status","Сравниваются "+chosen.map(n=>countryLabel(n,countries)).join(", ")+".");
  const years=[...new Set(h.records.map(r=>r.year))].sort((a,b)=>a-b);
  const datasets=chosen.map((name,i)=>{const m=new Map(countryAnnualRows(name,h.records).map(x=>[x.year,x.score]));return {label:countryLabel(name,countries),data:years.map(y=>m.get(y)??null),borderColor:palette[i],backgroundColor:palette[i],tension:.18,pointRadius:2,spanGaps:false};});
  text("#comparison-year",describeSharedYear(years,datasets));
  draw("compare-chart",chartConfig("line",datasets,years,{yMin:0,yMax:10}));
  const table=$("#compare-table");table.replaceChildren();const head=make("thead"),hr=make("tr");hr.append(make("th",null,"Показатель (вклад 2024)"));chosen.forEach(n=>hr.append(make("th",null,countryLabel(n,countries))));head.append(hr);table.append(head);
  const body=make("tbody");for(const key of keys){const tr=make("tr");tr.append(make("th",null,factorLabels[key]));chosen.forEach(n=>{const td=make("td",null,formatScore(countries.find(c=>c.name===n)?.contributions[key]));td.dataset.label=countryLabel(n,countries);tr.append(td);});body.append(tr);}table.append(body);
  const links=$("#compare-links");links.replaceChildren();
  chosen.forEach(n=>links.append(makeLink(reportCountryUrl(n),"Карточка: "+countryLabel(n,countries)+" ↗","button button--small button--outline")));
  const items=chosen.map(n=>countries.find(c=>c.name===n)).filter(Boolean).sort((a,b)=>b.score-a.score);
  if(items.length>=2){const hi=items[0],low=items.at(-1),diff=hi.score-low.score;
   if(diff===0) {
     text("#compare-summary", "Страны с одинаковой оценкой в выпуске 2024 года — "+items.map(x=>x.nameRu).join(", ")+". Для каждой указано "+formatScore(hi.score)+" балла по шкале от 0 до 10. В источнике значения округлены до тысячных. Совпадение оценок с такой точностью не означает, что совпадают ответы всех участников опроса или вклады отдельных факторов.");
     return;
   }
   text("#compare-summary",`Среди выбранных стран в опубликованном рейтинге 2024 года более высокая оценка жизни зафиксирована у страны «${hi.nameRu}»: ${formatScore(hi.score)} балла. Для страны «${low.nameRu}» она составляет ${formatScore(low.score)} балла. Разница равна ${formatScore(diff)} балла по шкале от 0 до 10. График выше описывает отдельные годовые наблюдения и не включает значение отчёта 2024. Приведённое сопоставление носит описательный характер и не объясняет причин различий.`);}
 }
 selects.forEach(el=>el.addEventListener("change",render));render();
 }catch(e){introError("compare-status",e);}
}
async function renderFactors(){
 try{
 const {countries}=await loadData("countries");const all=countries;
 const select=$("#factor-select");
 $("#explain-factor").addEventListener("click",e=>openInfo(select.value,e.currentTarget));
 function scatter(){
  const key=select.value;const points=all.filter(c=>typeof c.contributions?.[key]==="number"&&typeof c.score==="number").map(c=>({x:c.contributions[key],y:c.score,label:c.nameRu||c.name}));
  const config=chartConfig("scatter",[{label:factorLabels[key]+" (вклад в баллах)",data:points,backgroundColor:palette[0],pointRadius:4,pointHoverRadius:6}],[],{yMin:0,yMax:10});
  config.options.plugins.tooltip={callbacks:{label:ctx=>ctx.raw.label+": вклад "+formatScore(ctx.raw.x)+", оценка "+formatScore(ctx.raw.y)}};
  draw("factor-scatter",config);
  if(points.length<2){
   text("#factor-summary",`Для фактора «${factorLabels[key]}» доступно ${points.length} сопоставимых наблюдений. Этого недостаточно, чтобы анализировать взаимосвязь двух величин или делать вывод о её направлении. Отсутствующие показатели исключены из построения; их не заменяют нулями. Даже если отдельная точка показана, она описывает только соответствующую страну в отчётном срезе 2024 года. Для содержательного сравнения следует выбрать другой фактор с достаточным числом наблюдений. Сведения о методике приведены в разделе «О данных».`);
   return;
  }
  const hi=[...points].sort((a,b)=>b.y-a.y)[0],lo=[...points].sort((a,b)=>a.y-b.y)[0];
  text("#factor-summary",`Выбран фактор «${factorLabels[key]}». На диаграмме представлено ${points.length} стран отчёта 2024. Например, ${hi.label} имеет оценку жизни ${formatScore(hi.y)} и вклад фактора ${formatScore(hi.x)}, тогда как ${lo.label} — ${formatScore(lo.y)} и ${formatScore(lo.x)} соответственно. Каждая точка отражает пару значений из одного отчётного среза; возможная статистическая связь не является доказательством причинности.`);
 }
 select.addEventListener("change",scatter);scatter();
 const countrySelect=$("#calculator-country");fillSelect(countrySelect,all);countrySelect.value="Moldova";
 const controls=$("#calculator-inputs");for(const [key,label] of Object.entries(factorLabels)){const box=make("div");const header=make("label","slider-label");header.htmlFor="weight-"+key;header.append(document.createTextNode(label));const value=make("strong",null,"3");header.append(value);const slider=make("input");slider.id="weight-"+key;slider.type="range";slider.min="0";slider.max="5";slider.step="1";slider.value="3";slider.dataset.factor=key;slider.addEventListener("input",()=>value.textContent=slider.value);box.append(header,slider);controls.append(box);}
 function invalidate(){
   text("#calculator-result","Нажмите «Рассчитать балл», чтобы получить результат для выбранных условий.");
 }
 controls.addEventListener("input",invalidate);
 countrySelect.addEventListener("change",invalidate);
 $("#calculate-btn").addEventListener("click",()=>{
  const country=all.find(c=>c.name===countrySelect.value),weights=[...controls.querySelectorAll("input")].map(input=>({key:input.dataset.factor,weight:Number(input.value)}));const requested=weights.filter(w=>w.weight>0),total=requested.reduce((s,w)=>s+w.weight,0);
  const out=$("#calculator-result");out.replaceChildren();
  if(!country||!total){out.textContent="Выберите страну и задайте ненулевой вес хотя бы одного фактора.";return;}
  const valid=requested.map(w=>({...w,value:normalizeContribution(country.contributions[w.key],getFactorRange(all,w.key))})).filter(x=>x.value!==null);
  if(!valid.length){out.textContent="Для выбранных факторов отсутствуют значения. Расчёт невозможен.";return;}
  const den=valid.reduce((s,w)=>s+w.weight,0),score=valid.reduce((s,w)=>s+w.weight*w.value,0)/den;
  out.append(make("div","eyebrow","Условный персональный индекс"),make("h3",null,country.nameRu||country.name),make("strong",null,formatScore(score)+" / 1"),make("p",null,"Баллы вычислены как взвешенное среднее нормированных вкладов по диапазону стран отчёта 2024. Учтено факторов: "+valid.length+" из "+requested.length+". Это учебная модель, не объективная оценка жизни и не рекомендация."));
  const resultButton=make("button","button button--small button--light","Подробнее о результате");
  resultButton.type="button";
  resultButton.setAttribute("aria-haspopup","dialog");
  resultButton.addEventListener("click",()=>{
    const components=valid.map(v=>factorLabels[v.key]+" × "+v.weight).join(", ");
    const omitted=requested.filter(w=>!valid.some(v=>v.key===w.key)).map(v=>factorLabels[v.key]);
    const note=omitted.length ? " Нет данных по выбранным факторам — "+omitted.join(", ")+". Их веса исключены." : "";
    openDetails("Результат подбора",country.nameRu+" — "+formatScore(score)+" из 1. Учтены нормированные вклады с весами — "+components+". Сумма весов — "+den+"."+note+" Изменение приоритетов не меняет место в отчёте.",resultButton);
  });
  out.append(resultButton);
  if(valid.length<requested.length)out.append(make("p","help-text","Некоторые факторы исключены из расчёта из-за отсутствующих значений."));
 });
 }catch(e){text("#factor-summary","Ошибка загрузки данных: "+e.message);text("#calculator-result","Нет данных для расчёта.");console.error(e);}
}
async function main(){
 if(page==="index.html")await renderIndex();
 else if(page==="countries.html")await renderCatalog();
 else if(page==="country.html")await renderCountry();
 else if(page==="compare.html")await renderCompare();
 else if(page==="factors.html")await renderFactors();
}
main();
