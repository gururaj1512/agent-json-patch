'use strict';

// MODULES //

var stylistic = require( '@stylistic/eslint-plugin' );


// VARIABLES //

/*
    Matches each `js` and `ts` code block in a README.
    Blocks with type annotations are marked `typescript` instead, as ESLint cannot read them.
*/
var RE_CODE_BLOCK = /^```(?:js|ts)\n([\s\S]*?)^```$/gm;

// How code looks, in every file:
var FORMATTING = {
	'curly': 'error',
	'@stylistic/brace-style': 'error',
	'@stylistic/comma-dangle': 'error',
	'@stylistic/comma-spacing': 'error',
	'@stylistic/computed-property-spacing': [ 'error', 'always' ],
	'@stylistic/eol-last': 'error',
	'@stylistic/key-spacing': 'error',
	'@stylistic/keyword-spacing': 'error',
	'@stylistic/list-style': [ 'error', {
		'singleLine': {
			'spacing': 'always'
		},
		'overrides': {
			// No inline objects:
			'ObjectExpression': {
				'singleLine': {
					'maxItems': 0
				}
			}
		}
	} ],
	'@stylistic/multiline-comment-style': [ 'error', 'bare-block' ],
	'@stylistic/no-multi-spaces': 'error',
	'@stylistic/no-trailing-spaces': 'error',
	'@stylistic/quote-props': 'error',
	'@stylistic/quotes': [ 'error', 'single' ],
	'@stylistic/semi': 'error',
	'@stylistic/space-before-blocks': 'error',
	'@stylistic/space-infix-ops': 'error',
	'@stylistic/spaced-comment': 'error'
};

// How code is written, in our own files:
var CONVENTIONS = {
	'@stylistic/indent': [ 'error', 'tab', {
		'SwitchCase': 0
	} ],

	// An empty line above each comment, except above an output comment:
	'@stylistic/lines-around-comment': [ 'error', {
		'allowBlockStart': true,
		'allowObjectStart': true,
		'beforeLineComment': true,
		'ignorePattern': '^ (=>|returns)'
	} ],

	// An empty line above each loop:
	'@stylistic/padding-line-between-statements': [ 'error', {
		'blankLine': 'always',
		'prev': '*',
		'next': [ 'for', 'while' ]
	} ],
	'eqeqeq': 'error',
	'func-names': 'error',
	'no-loop-func': 'error',
	'no-restricted-syntax': [ 'error', 'ArrowFunctionExpression', 'ClassDeclaration', 'TemplateLiteral' ],
	'no-undef': 'error',
	'no-unused-vars': 'error',
	'one-var': [ 'error', 'never' ]
};


// FUNCTIONS //

/**
* Finds the code blocks in a README.
*
* @private
* @param {string} text - README contents
* @returns {Array<Object>} code blocks
*/
function findCodeBlocks( text ) {
	var blocks = [];
	text.replace( RE_CODE_BLOCK, function onBlock( match, code, index ) {
		// Start with the empty lines above the block, so that errors show the line in the README:
		var before = text.slice( 0, index ).replace( /[^\n]/g, '' ) + '\n';
		var block = {
			'text': before + code,
			'filename': 'block.js'
		};
		blocks.push( block );
	});
	return blocks;
}

/**
* Joins the errors of all code blocks into one list.
*
* @private
* @param {Array<Array>} messages - errors for each code block
* @returns {Array} errors
*/
function joinMessages( messages ) {
	return messages.flat();
}


// EXPORTS //

module.exports = [
	{
		'plugins': {
			'@stylistic': stylistic
		},
		'rules': FORMATTING
	},
	{
		'files': [ '**/*.js' ],
		'languageOptions': {
			'sourceType': 'commonjs',
			'globals': {
				'console': 'readonly'
			}
		}
	},
	{
		'files': [ '**/*.js', '**/*.mjs' ],
		'ignores': [ '**/README.md/*' ],
		'rules': CONVENTIONS
	},
	{
		'files': [ '**/README.md' ],
		'processor': {
			'preprocess': findCodeBlocks,
			'postprocess': joinMessages
		}
	},
	{
		'files': [ '**/README.md/*.js' ],
		'languageOptions': {
			'sourceType': 'module'
		},
		'rules': {
			'@stylistic/indent': [ 'error', 4 ]
		}
	}
];
