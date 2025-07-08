import { useEffect, useState } from "react";
import { fetchNasa } from "./nasaApi";

const useNasa = (resource, params) => {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const paramsKey = JSON.stringify(params || {});

  useEffect(() => {
    let active = true;
    setState({ data: null, loading: true, error: null });

    fetchNasa(resource, JSON.parse(paramsKey))
      .then((data) => active && setState({ data, loading: false, error: null }))
      .catch((error) => active && setState({ data: null, loading: false, error: error.message }));

    return () => {
      active = false;
    };
  }, [resource, paramsKey]);

  return state;
};

export default useNasa;
