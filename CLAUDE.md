# Project rules

## Keep the Atlas true

A change to architecture, data shapes, an API route, a user flow, an outside service or the delivery process updates the Atlas in the same change: the model in `docs/diagrams/model/`, then the views and stories that point at it. Run `cd docs/diagrams && npm run atlas`. After checking the flagged items against the code, record them with `node tools/build.mjs --verify --complete`. Never draw something that does not exist, and keep security findings out of this public repository.
