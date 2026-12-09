
interface PageHeaderProps {
  title: string;
  description: string;
}

const PageHeader = ({ title, description }: PageHeaderProps) => {
  return (
    <section className="page-header">
      <p className="eyebrow">BETHLEHEMHUB COMMUNITY</p>
      <h1>{title}</h1>
      <p>{description}</p>
    </section>
  );
};

export default PageHeader;
