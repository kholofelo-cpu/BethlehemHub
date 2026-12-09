
import ResourcePage from '../components/layout/common/ResourcePage';

const NewsPage = () => (
  <ResourcePage
    title="Community News"
    description="Stay informed about news and updates."
    endpoint="/api/news"
  />
);

export default NewsPage;
