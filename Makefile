.PHONY: demo model test
demo:
	python3 run.py
model:
	python3 run.py --model
test:
	python3 -m unittest -v
