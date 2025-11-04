## Setup for the TwelveLabs Indexing for the Local Video

After navigative to the file -

# 1. Build with TypeScript 
```
npx tsc --outDir build --module NodeNext --target ES2022
```

# 2. Verify build
```
ls -la build/index.js
```


Edit the config on the client side -
```
{
  "mcpServers": {
    "twelvelabs-indexing": {
      "command": "node",
      "args": ["/Users/hrishikesh/Desktop/tl-index-mcp/twelvelabs-indexing/build/index.js"],
      "env": {
        "TWELVELABS_API_KEY": "Your TL API KEY"
      }
    }
  }
}
```