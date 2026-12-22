# Build, check, and publish the book. The engine is bookkit, a checkout beside this
# repository (see book.config.ts).
#   make dev       build the working tree, serve http://localhost:4400, rebuild on change
#   make build     strict build of the working tree into _site/
#   make check     build from the last commit, then load every page in a browser
#   make deploy    strict build from the last commit, check, publish
#   make worktree N=figures   a checkout of its own on branch draft/figures;
#                             `make unworktree N=figures` removes it once merged
# A published build reads the last commit, never the working tree, so a chapter that is
# still being written is not published half done.

HOST ?= changkunde
DEST ?= /www/changkun.de/agent-eval/
BASE ?= /agent-eval/
SNAPSHOT ?= .cache/snapshot
BOOKKIT = node node_modules/bookkit/bin/bookkit.ts

node_modules: package.json
	npm install

dev: node_modules
	npm run dev

build: node_modules
	npm run build

snapshot: node_modules
	rm -rf $(SNAPSHOT) && mkdir -p $(SNAPSHOT)
	git archive HEAD | tar -x -C $(SNAPSHOT)
	ln -s $(CURDIR)/node_modules $(SNAPSHOT)/node_modules

site: snapshot
	cd $(SNAPSHOT) && $(BOOKKIT) build --out $(CURDIR)/_site
	git archive --format=zip --prefix=agent-eval-companion/ -o _site/agent-eval-companion.zip HEAD code data projects

check: site
	$(BOOKKIT) shots --all
	$(BOOKKIT) sweep zh/index.html zh/foundations/01-agent-vs-model.html zh/statistics/14-intervals.html en/index.html en/statistics/14-intervals.html --base $(BASE)
	$(BOOKKIT) bounce zh/foundations/01-agent-vs-model.html --base $(BASE)
	node tools/lastline.ts
	python3 tools/check_text.py _site
	node tools/app-e.ts --check
	node tools/app-g.ts --check
	node tools/app-i.ts --check
	cd $(SNAPSHOT) && node tools/catalogue.ts --check
	node tools/app-h.ts --check
	node tools/refs-en.ts --check
	python3 tools/headings.py
	python3 tools/parity.py --quiet --complete

deploy: check
	rsync -az --delete _site/ $(HOST):$(DEST)
	@echo "published to https://changkun.de/agent-eval/ and /agent-eval/en/"

WORKTREES ?= $(abspath $(CURDIR)/../.worktrees)
worktree: node_modules
	@test -n "$(N)" || (echo "usage: make worktree N=figures" && exit 1)
	git worktree add -q -b draft/$(N) $(WORKTREES)/ae-$(N) HEAD
	ln -s $(CURDIR)/node_modules $(WORKTREES)/ae-$(N)/node_modules
	@echo "$(WORKTREES)/ae-$(N) on branch draft/$(N)"

unworktree:
	@test -n "$(N)" || (echo "usage: make unworktree N=figures" && exit 1)
	rm -f $(WORKTREES)/ae-$(N)/node_modules
	git worktree remove --force $(WORKTREES)/ae-$(N)
	git branch -q -D draft/$(N)

.PHONY: dev build snapshot site check deploy worktree unworktree
