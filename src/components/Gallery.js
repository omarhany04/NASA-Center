import { useState } from "react";
import useNasa from "../utils/useNasa";

const Gallery = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const imagesPerPage = 12;

  const { data, loading, error } = useNasa(
    "gallery",
    startDate && endDate ? { start: startDate, end: endDate } : undefined
  );
  const images = data || [];

  const totalPages = Math.ceil(images.length / imagesPerPage);
  const startIndex = (currentPage - 1) * imagesPerPage;
  const currentImages = images.slice(startIndex, startIndex + imagesPerPage);

  return (
    <div className="p-5">
      <h1 className="text-2xl font-bold text-center mb-5">NASA Image Gallery</h1>
      
      <div className="flex justify-center space-x-4 mb-5">
        <input 
          type="date" 
          value={startDate} 
          onChange={(e) => {
            setStartDate(e.target.value);
            setCurrentPage(1);
          }}
          className="border p-2 rounded-md text-gray-500" 
        />
        <input 
          type="date" 
          value={endDate} 
          onChange={(e) => {
            setEndDate(e.target.value);
            setCurrentPage(1);
          }}
          className="border p-2 rounded-md text-gray-500"
        />
      </div>

      {loading ? (
        <p className="text-center">Loading...</p>
      ) : images.length === 0 ? (
        <p className="text-center text-red-500">{error || "No images found for the selected date range."}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {currentImages.map((image) => (
              <div key={image.date} className="rounded-md overflow-hidden shadow-lg">
                <img src={image.thumbnail || image.url} alt={image.title} loading="lazy" className="w-full h-40 object-cover" />
                <p className="text-center p-2">{image.title}</p>
                <p className="text-center text-sm text-gray-500">{image.date}</p>
              </div>
            ))}
          </div>

          <div className="flex justify-center items-center mt-5 space-x-2">
            <button 
              className={`px-3 py-1 rounded-md ${currentPage === 1 ? "bg-gray-400 cursor-not-allowed" : "bg-blue-500 hover:bg-blue-700"}`}
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              &lt;
            </button>

            {[...Array(totalPages)].map((_, index) => (
              <button
                key={index}
                className={`px-3 py-1 rounded-md ${currentPage === index + 1 ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-500"}`}
                onClick={() => setCurrentPage(index + 1)}
              >
                {index + 1}
              </button>
            ))}

            <button 
              className={`px-3 py-1 rounded-md  ${currentPage === totalPages ? "bg-gray-400 cursor-not-allowed" : "bg-blue-500 hover:bg-blue-700"}`}
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              &gt;
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Gallery;