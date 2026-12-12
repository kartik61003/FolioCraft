# FolioCraft

FolioCraft is a personal portfolio website for showcasing projects, skills, experience, and professional achievements.

## Features

- Responsive portfolio layout
- Project showcase
- Skills and experience sections
- About and contact information
- Easy-to-customize content and styling

## Environment Variables

Create a `.env` file in the project root. Add your Gemini API key and set `MY_APP_URL` to the local URL where the app is currently running:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:5173
```

Replace `MY_GEMINI_API_KEY` with your actual Gemini API key. Update `MY_APP_URL` if the development server is using a different local URL.

## Getting Started

### Prerequisites

Install the project's required runtime and package manager before getting started.

### Installation

```bash
git clone <repository-url>
cd FolioCraft
npm install
```

### Development

```bash
npm run dev
```

Open the local URL displayed by the development server in your browser.

### Production

```bash
npm run build
npm run preview
```

## Customization

Update the portfolio content, project information, links, and styles to match your personal brand. Replace placeholder images and metadata with your own details before deployment.

## Deployment

Build the project and deploy the generated output to a static hosting provider such as GitHub Pages, Vercel, Netlify, or Cloudflare Pages.

## Contributing

Contributions are welcome. Please open an issue to discuss significant changes before submitting a pull request.

## License

This project is licensed under the MIT License.

Copyright (c) 2025 Kartik Sharma

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
