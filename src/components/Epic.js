import useNasa from "../utils/useNasa";

const Epic = () => {
  const { data: images, error } = useNasa("epic");

  return (
    <div className="p-5">
      <h1 className="text-2xl font-bold">Earth Images from EPIC</h1>
      {!images && <p className="mt-3">{error || "Loading..."}</p>}
      <div className="grid grid-cols-2 gap-4 mt-3">
        {images?.map((image) => (
          <img
            key={image.id}
            src={image.url}
            alt={`Earth captured by EPIC on ${image.date}`}
            className="rounded-md"
          />
        ))}
      </div>
    </div>
  );
};

export default Epic;
