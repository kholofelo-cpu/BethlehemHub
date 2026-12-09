
import { useCallback, useEffect, useState } from 'react';
import api from '../../../services/api';
import PageHeader from './PageHeader';
import Loading from './Loading';
import ErrorMessage from './ErrorMessage';

interface ResourcePageProps {
  title: string;
  description: string;
  endpoint: string;
}

interface ResourceRecord {
  id?: string | number;
  name?: string;
  title?: string;
  company?: string;
  description?: string;
  body?: string;
  location?: string;
  category?: string;
  date?: string;
}

const ResourcePage = ({
  title,
  description,
  endpoint,
}: ResourcePageProps) => {
  const [records, setRecords] = useState<ResourceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    api.get<ResourceRecord[]>(endpoint)
      .then((data) => {
        if (!cancelled) {
          setRecords(data);
          setError('');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load information.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [endpoint]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await api.get<ResourceRecord[]>(endpoint);
      setRecords(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load information.'
      );
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  return (
    <div className="resource-page">
      <PageHeader title={title} description={description} />

      <section className="resource-content">
        {loading && (
          <Loading message={`Loading ${title.toLowerCase()}...`} />
        )}

        {!loading && error && (
          <ErrorMessage message={error} onRetry={loadRecords} />
        )}

        {!loading && !error && records.length === 0 && (
          <p className="empty-state">
            No {title.toLowerCase()} are available yet. Please check again later.
          </p>
        )}

        {!loading && !error && records.length > 0 && (
          <div className="resource-grid">
            {records.map((record, index) => (
              <article
                className="resource-card"
                key={record.id ?? `${endpoint}-${index}`}
              >
                <h2>
                  {record.name ||
                    record.title ||
                    record.company ||
                    `Community listing ${index + 1}`}
                </h2>

                {record.category && <p>{record.category}</p>}
                {record.description && <p>{record.description}</p>}

                {!record.description && record.body && (
                  <p>{record.body}</p>
                )}

                {record.location && (
                  <p>Location: {record.location}</p>
                )}

                {record.date && (
                  <p>
                    Date: {new Date(record.date).toLocaleDateString()}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default ResourcePage;
