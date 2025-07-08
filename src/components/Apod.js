import useNasa from "../utils/useNasa";

const Apod = () => {
  const { data: apod, error } = useNasa("apod");

  return (
    <div className="p-5">
      {apod ? (
        <div>
          <h1 className="text-2xl font-bold">{apod.title}</h1>
          <p className="text-sm">{apod.date}</p>
          {apod.media_type === "video" ? (
            <iframe src={apod.url} title={apod.title} className="w-full aspect-video mt-3 rounded-md" allowFullScreen />
          ) : (
            <img src={apod.url} alt={apod.title} className="w-full mt-3 rounded-md" />
          )}
          <p className="mt-3">{apod.explanation}</p>
        </div>
      ) : (
        <p>{error || "Loading..."}</p>
      )}
    </div>
  );
};

export default Apod;
