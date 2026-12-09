
import ResourcePage from '../components/layout/common/ResourcePage';

const EventsPage = () => (
  <ResourcePage
    title="Community Events"
    description="Discover upcoming events and activities."
    endpoint="/api/events"
  />
);

export default EventsPage;
