import { ProjectShowcase } from './ProjectShowcase';

/** 03 — Software Development: data-driven showcase with category tabs. */
export function SoftwareDev() {
  return (
    <ProjectShowcase
      id="software"
      domain="software"
      index="03"
      eyebrow="Software Development"
      tone="blue"
      title={
        <>
          Code that ships, <em>solves and scales.</em>
        </>
      }
      lead="Websites, applications, tools and APIs — this is where my software work lives. Real projects will appear here as they are published; until then, the slots below show exactly where they belong."
    />
  );
}
