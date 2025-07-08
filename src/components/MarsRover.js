import useNasa from "../utils/useNasa";

const MarsRover = () => {
  const { data: photos, error } = useNasa("mars");

  return (
    <div className="p-5">
      <h1 className="text-2xl font-bold">Mars Rover Photos</h1>
      {!photos && <p className="mt-3">{error || "Loading..."}</p>}
      <div className="grid grid-cols-2 gap-4 mt-3">
        {photos?.map(photo => (
          <img key={photo.id} src={photo.url} alt={`Mars seen by ${photo.rover} on sol ${photo.sol}`} loading="lazy" className="rounded-md" />
        ))}
      </div>
    </div>
  );
};

export default MarsRover;
