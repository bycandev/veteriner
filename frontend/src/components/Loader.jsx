export default function Loader({ fullscreen = false, text = 'Yükleniyor...' }) {
  return (
    <div className={fullscreen ? 'loader loader-full' : 'loader'}>
      <div className="spinner" />
      <span>{text}</span>
    </div>
  );
}
