const key='bolonia.demo.reservas.v1';

export function demoReservations(){
  const saved=localStorage.getItem(key);
  return saved?JSON.parse(saved):[];
}
export function addDemoReservation(row){
  const rows=demoReservations();
  if(!rows.some(existing=>existing.id===row.id)){
    localStorage.setItem(key,JSON.stringify([{...row,status:'Pendiente'},...rows]));
  }
}
export function updateDemoReservation(id,status){
  const rows=demoReservations();
  const row=rows.find(item=>item.id===id);
  if(!row||row.status!=='Pendiente')return false;
  row.status=status;
  localStorage.setItem(key,JSON.stringify(rows));
  return true;
}
export function whatsappNumber(phone){
  const digits=phone.replace(/\D/g,'');
  if(phone.startsWith('+'))return digits;
  return digits.length===8?'505'+digits:digits;
}
