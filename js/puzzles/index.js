// Every puzzle the site knows, with everything the pages need.
(function (root) {
  const RC = (root.RC = root.RC || {});

  RC.puzzles = [
    { def: RC.cube3, check: RC.checkCube3, solve: RC.solveCube3, lesson: RC.cube3Lesson },
    { def: RC.cube2, check: RC.checkCube2, solve: RC.solveCube2, lesson: RC.cube2Lesson },
    { def: RC.pyraminx, check: RC.checkPyraminx, solve: RC.solvePyraminx, lesson: RC.pyraminxLesson },
    { def: RC.skewb, check: RC.checkSkewb, solve: RC.solveSkewb, lesson: RC.skewbLesson },
    { def: RC.ivy, check: RC.checkIvy, solve: RC.solveIvy, lesson: RC.ivyLesson },
    // These have a guide but no solver.
    { def: RC.cube4, lesson: RC.cube4Lesson },
    { def: RC.cube5, lesson: RC.cube5Lesson },
    { def: RC.megaminx, lesson: RC.megaminxLesson },
    { def: RC.square1, lesson: RC.square1Lesson },
    { def: RC.mirror, lesson: RC.mirrorLesson },
    { def: RC.fisher, lesson: RC.fisherLesson },
    { def: RC.axis, lesson: RC.axisLesson },
  ].filter((p) => p.def); // the Solve page does not load the ones without a solver
})(globalThis);
