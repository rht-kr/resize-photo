# Third party notices

ResizePhoto uses the following third party packages and model assets:

- `@huggingface/transformers` — Apache License 2.0.
- `jszip` — dual licensed under MIT or GPL-3.0-or-later; ResizePhoto uses the MIT option.
- `lucide-react` — ISC License.
- `vikasghodke/bg-remover-512` — MIT License. This quantized BiRefNet-Lite export is based on the BiRefNet-Lite model by Zheng Peng et al.

The background-removal model is fetched from Hugging Face on first use and cached by the browser. User photos are processed locally and are not uploaded to Hugging Face.

Model citation:

> Zheng, P. et al. “Bilateral Reference for High-Resolution Dichotomous Image Segmentation.” CAAI Artificial Intelligence Research, 2024.
