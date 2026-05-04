import { useEffect, useState } from 'react';

export default function useAsyncData({
  load,
  dependencies = [],
  initialData = null,
  errorMessage = 'Unable to load data.'
}) {
  const [data, setData] = useState(initialData);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function run() {
      setPending(true);
      setError('');

      try {
        const result = await load();

        if (!ignore) {
          setData(result);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || errorMessage);
        }
      } finally {
        if (!ignore) {
          setPending(false);
        }
      }
    }

    run();

    return () => {
      ignore = true;
    };
  }, dependencies);

  return {
    data,
    setData,
    pending,
    error,
    setError
  };
}