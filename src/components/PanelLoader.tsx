export default function PanelLoader() {
 return <div className="panel-loader" role="status" aria-label="Cargando panel">
  <div className="panel-loader-mark" aria-hidden="true"><span /></div>
  <span className="panel-loader-caption">Preparando tu espacio</span>
 </div>;
}
