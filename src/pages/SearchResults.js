import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { fetchNasa } from "../utils/nasaApi";
import { askAssistant } from "../utils/chatApi";

const SearchResults = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const location = useLocation();
  const query = new URLSearchParams(location.search).get("q");

  useEffect(() => {
    if (!query) {
      setResults([]);
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError(null);

    const fetchData = async () => {
      try {
        const images = await fetchNasa("search", { q: query });
        if (images.length > 0) return images;
      } catch (err) {
        console.error("Error fetching search data:", err);
      }
      // Ask the assistant when NASA's library has no match
      const reply = await askAssistant([{ role: "user", text: `Give a brief explanation about: ${query}` }]);
      return [{ title: "AI Assistant", description: reply.answer }];
    };

    fetchData()
      .then((data) => active && setResults(data))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [query]);

  return (
    <div className="p-5">
      <h1 className="text-2xl font-bold">Search Results for "{query}"</h1>
      {loading ? (
        <p>Loading...</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : results.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map((item, index) => (
            <div key={index} className="border p-3 rounded-md shadow-lg">
              {item.imageUrl && (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-48 object-cover rounded-md"
                />
              )}
              <h2 className="font-bold mt-2">{item.title}</h2>
              <p className="text-sm">{item.description}</p>
            </div>
          ))}
        </div>
      ) : (
        <p>No results found.</p>
      )}
    </div>
  );
};

export default SearchResults;
