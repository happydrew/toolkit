const exampleJson = {
    "store": {
        "book": [
            { "category": "reference", "author": "Nigel Rees", "title": "Sayings of the Century", "price": 8.95 },
            { "category": "fiction", "author": "Evelyn Waugh", "title": "Sword of Honour", "price": 12.99 },
            { "category": "fiction", "author": "Herman Melville", "title": "Moby Dick", "isbn": "0-553-21311-3", "price": 8.99 },
            { "category": "fiction", "author": "J.R.R. Tolkien", "title": "The Lord of the Rings", "isbn": "0-395-19395-8", "price": 22.99 }
        ],
        "bicycle": {
            "color": "red",
            "price": 19.95
        }
    }
};

const exampleJsonPath = "$.store.book[*].author";

const container = document.getElementById('jsonInput');
const options = {
    mode: 'code',
    modes: ['code', 'tree'], // allowed modes
    onError: function (err) {
        alert(err.toString());
    },
    onModeChange: function (newMode, oldMode) {
        console.log('Mode switched from', oldMode, 'to', newMode);
    }
};
const editor = new JSONEditor(container, options);

document.getElementById('parseButton').addEventListener('click', function () {
    const jsonInput = editor.get();
    const jsonPathInput = document.getElementById('jsonPathInput').value;
    const output = document.getElementById('output');
    const elementNum = document.getElementById('elementNum');
    try {
        const jsonPathResult = jsonpath.query(jsonInput, jsonPathInput);
        const resultString = jsonPathResult.join(',');
        output.value = resultString;
        elementNum.value = jsonPathResult.length;
    } catch (e) {
        output.value = 'Error parsing JSON or JSONPath expression. Please check your input.';
        console.error(e);
    }
});

document.getElementById('formatButton').addEventListener('click', function () {
    try {
        const jsonData = editor.get();
        editor.set(jsonData); // This will format the JSON
    } catch (e) {
        alert('Invalid JSON. Please check your input.');
        console.error(e);
    }
});

document.getElementById('exampleJsonButton').addEventListener('click', function () {
    editor.set(exampleJson);
});

document.getElementById('exampleJsonPathButton').addEventListener('click', function () {
    document.getElementById('jsonPathInput').value = exampleJsonPath;
});
