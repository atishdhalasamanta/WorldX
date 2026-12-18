"use client";

import * as React from "react";

type Direction = "ltr" | "rtl";

interface DirectionContextType {
  dir: Direction;
}

const DirectionContext = React.createContext<DirectionContextType>({ dir: "ltr" });

export function DirectionProvider({
  dir = "ltr",
  children,
}: {
  dir?: Direction;
  children: React.ReactNode;
}) {
  return (
    <DirectionContext.Provider value={{ dir }}>
      <div dir={dir} className="contents">
        {children}
      </div>
    </DirectionContext.Provider>
  );
}

export function useDirection() {
  return React.useContext(DirectionContext);
}
