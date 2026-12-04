export const services = [
  ['lavado','Lavado vehicular','Detallado','portada','Lavado para el mantenimiento habitual de tu vehículo.'],
  ['limpieza','Limpieza profunda','Detallado','limpieza-tapiceria','Cuidado interior y exterior. Contanos qué zonas querés recuperar.'],
  ['pulido','Pulido y corrección de pintura','Detallado','cera','Consultá por pulido, corrección de pintura y opciones de protección.'],
  ['polarizado','Polarizado SunTek CIR','Vidrios y polarizado','polarizado','Película nanocerámica. Consultá por tonos, cobertura y garantía.'],
  ['vidrio','Pulido y sellado de vidrios','Vidrios y polarizado','vidrio','Pedí una evaluación de manchas, opacidad y sellado cerámico.'],
  ['focos','Restauración de focos','Vidrios y polarizado','focos','Pulido para recuperar claridad en focos opacos.'],
  ['retractil','Lona retráctil','Accesorios','retractil','Consultá compatibilidad para la batea de tu pickup.'],
  ['fold','Lona Four Fold','Accesorios','fold','Cubierta plegable de cuatro secciones.'],
  ['interior','Alfombras y forros','Accesorios','alfombras-pvc','Consultá alfombras PVC o forros de asiento para tu modelo.']
];
export const combos = [
  ['cleaner','Cleaner Wax','Consultar alcance','Limpieza, pulido y protección en un paso.'],
  ['gold','Gold Class','Espuma Gold Class','Cera Gold Class y renovador exterior.'],
  ['ultimate','Ultimate','Ultimate Wash and Wax','Cera en pasta Ultimate y renovador interior y exterior.'],
  ['ceramic','Ceramic Wax','Hybrid Ceramic Wash and Wax','Hybrid Ceramic Wax y renovador interior y exterior.'],
  ['m27','M27','Hybrid Ceramic Wash and Wax','Aplicación M27 y renovador interior y exterior.']
];
export const options = Object.fromEntries([...services.map(([id,name])=>[id,name]), ...combos.map(([id,name])=>[id,'Combo '+name])]);
export const statuses = ['Pendiente','En conversación','Confirmada','Completada','Cancelada'];
