import useNasa from "../utils/useNasa";

const Neo = () => {
  const { data: asteroids, error } = useNasa("neo");

  return (
    <div className="p-5">
      <h1 className="text-2xl font-bold">Near-Earth Objects</h1>
      {!asteroids && <p className="mt-3">{error || "Loading..."}</p>}
      <ul className="mt-3">
        {asteroids?.slice(0, 5).map((asteroid) => (
          <li key={asteroid.id} className="border p-3 mb-2 rounded-md">
            <p><strong>Name:</strong> {asteroid.name}</p>
            <p><strong>Size:</strong> {asteroid.diameter.toFixed(2)} meters</p>
            <p><strong>Close Approach:</strong> {asteroid.date}</p>
            <p><strong>Potentially Hazardous:</strong> {asteroid.hazardous ? "Yes" : "No"}</p>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Neo;
