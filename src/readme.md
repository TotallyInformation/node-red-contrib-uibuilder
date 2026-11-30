This folder contains source code for uibuilder.

Any code that requires some form of build step is mastered here.

* `components`

  Contains any custom web (w3c) components included in the uibuilder core.

* `elements`

  Will be used for any extended code used for specific element types in the `uib-element` node.

* `front-end-module`

  Contains any front-end (browser client) libraries that need a build step such as the main library, the ui library and the router library.

Note that other 3rd-party libraries and code that need a build step can be found in the various npm workspaces (`/packages`). Each workspace package has its own build.

Also, there is a core build/watch script `/bin/build.mjs` that acts as orchestrator and removes the need for a 3rd-party build tool such as `gulp`.
