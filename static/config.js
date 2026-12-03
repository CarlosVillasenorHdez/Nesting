/* Which modules are switched on.
   Available: "carton" (die nesting), "design" (box designer + catalogue), "labels", "parts" (MDF/acrylic/wood + plank catalogue).
   With a single module the home screen is skipped and the app opens straight into it.
   To bring the others back, list them here, e.g.  modules: ["carton", "design", "labels", "parts"]
   or open the app once with  /?modules=all  (or /?modules=carton,design). */
(function () {
  const ALL = ["carton", "design", "labels", "parts"], q = new URLSearchParams(location.search).get("modules");
  window.NESTBOX = { modules: q ? (q === "all" ? ALL : q.split(",")) : ["carton", "design"] };
})();
