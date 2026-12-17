export const tones = ['Violeta','Verde','Azul','Ámbar','Rosa'] as const;
export type BookItem = {
 id: string;
 text: string;
 emoji: string;
 tone: typeof tones[number];
 kind: 'task' | 'note';
 date: string;
 repeat: 'once' | 'daily' | 'weekly';
 completed: string[];
};
export type Book = { summary: string; stage: string; items: BookItem[] };
export const bookToday = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Dubai'}).format(new Date());
export function addDays(day:string,offset:number) {
 const date=new Date(day+'T12:00:00Z');
 date.setUTCDate(date.getUTCDate()+offset);
 return date.toISOString().slice(0,10);
}
export function occurrence(item:BookItem,day:string) {
 if(item.kind==='note' || day<item.date) return null;
 if(item.repeat==='once') return item.date;
 const diff=(Date.parse(day)-Date.parse(item.date))/86400000;
 return item.repeat==='daily'||diff%7===0 ? day : null;
}
export function tick(item:BookItem,day:string):BookItem {
 const key=occurrence(item,day);
 if(!key)return item;
 return {...item,completed:item.completed.includes(key)
  ?item.completed.filter(d=>d!==key):[...item.completed,key]};
}
export function moveItem(items:BookItem[],id:string,offset:number) {
 const from=items.findIndex(i=>i.id===id);
 const to=from+offset;
 if(from<0||to<0||to>=items.length)return items;
 const copy=items.slice();
 copy.splice(to,0,...copy.splice(from,1));
 return copy;
}
