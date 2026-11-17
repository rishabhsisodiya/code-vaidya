export default function Loading() {
  return (
    <>
      <h1>System status</h1>
      <section className="panel" aria-busy="true">
        <p className="lede">Checking the API…</p>
      </section>
    </>
  );
}
