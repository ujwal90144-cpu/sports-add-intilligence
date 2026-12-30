import { createContext, useContext, useState } from "react";

const FilterContext = createContext(null);

export function FilterProvider({ children }) {
  const [search, setSearch] = useState("");
  const [sport, setSport] = useState("All");

  function resetFilters() {
    setSearch("");
    setSport("All");
  }

  return (
    <FilterContext.Provider
      value={{
        search,
        setSearch,
        sport,
        setSport,
        resetFilters,
      }}
    >
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  const ctx = useContext(FilterContext);
  if (!ctx) {
    throw new Error("useFilters must be used inside FilterProvider");
  }
  return ctx;
}
