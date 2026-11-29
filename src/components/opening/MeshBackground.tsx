export function MeshBackground({ dim = false }: { dim?: boolean }) {
  return (
    <div className={"mesh" + (dim ? " dim" : "")} aria-hidden>
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="blob b3" />
      <div className="blob b4" />
      <div className="grain" />
    </div>
  );
}
