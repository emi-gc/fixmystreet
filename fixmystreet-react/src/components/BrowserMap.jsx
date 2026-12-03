"use client";

import dynamic from "next/dynamic";

const BrowserMap = dynamic(() => import("./StreetMap.jsx"), {
  ssr: false,
  loading: () => (
    <div className="map-frame">
      <div className="street-map">
        <p className="map-message" role="status">Loading map…</p>
      </div>
    </div>
  )
});

export default BrowserMap;
