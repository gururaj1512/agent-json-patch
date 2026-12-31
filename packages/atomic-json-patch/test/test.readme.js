'use strict';

// MODULES //

var format = require( 'util' ).format;
var tape = require( 'tape' );
var fs = require( 'fs' );


// VARIABLES //

// Matches each JavaScript code block in a README:
var RE_CODE_BLOCK = /^```js\n([\s\S]*?)^```$/gm;

// Matches the TypeScript code block in a README:
var RE_TYPESCRIPT = /^```typescript\n([\s\S]*?)^```$/m;

// Matches every comment which shows an expected value:
var RE_EXPECTED = /\/[/*] (?:=>|returns)/g;

// Matches a printed value which is shown in a comment below, over several lines or as text on one line:
var RE_PRINTED_VALUE = /console\.log\( (.*) \);\n\s*\/\* =>\n([\s\S]*?)\*\//g;
var RE_PRINTED_TEXT = /console\.log\( (.*) \);\n\s*\/\/ => (.*)/g;

// Matches an assigned value which is shown in a comment below:
var RE_ASSIGNED = /const (\w+) = .*\n\/\/ returns (.*)/g;


// FUNCTIONS //

/**
* Reads a file of this package.
*
* @private
* @param {string} name - path from this folder
* @returns {string} file contents
*/
function readFile( name ) {
	return fs.readFileSync( require.resolve( name ), 'utf8' );
}

/**
* Returns the JavaScript code of the README.
*
* @private
* @returns {string} code
*/
function readmeCode() {
	var blocks = Array.from( readFile( './../README.md' ).matchAll( RE_CODE_BLOCK ) );
	return blocks.map( getCode ).join( '\n' );

	/**
	* Returns the code of a block.
	*
	* @private
	* @param {Array<string>} match - match of a regular expression
	* @returns {string} code
	*/
	function getCode( match ) {
		return match[ 1 ];
	}
}

/**
* Replaces every comment which shows an expected value with a check.
*
* ## Notes
*
* -   For example, `console.log( error.code );` with the comment `=> NOT_FOUND` becomes `checkText( error.code, "NOT_FOUND" );`.
*
* @private
* @param {string} code - example code
* @returns {string} code with checks
*/
function addChecks( code ) {
	return code
		.replace( RE_PRINTED_VALUE, 'checkValue( $1, $2 );' )
		.replace( RE_PRINTED_TEXT, onText )
		.replace( RE_ASSIGNED, '$&\ncheckValue( $1, $2 );' );

	/**
	* Returns the check for a printed text.
	*
	* @private
	* @param {string} match - matched code
	* @param {string} value - code of the value
	* @param {string} text - expected text
	* @returns {string} check
	*/
	function onText( match, value, text ) {
		return 'checkText( ' + value + ', ' + JSON.stringify( text ) + ' );';
	}
}

/**
* Runs example code, and checks that every value is the one shown in its comment.
*
* @private
* @param {Object} t - test object
* @param {string} code - example code
*/
function runExamples( t, code ) {
	var count = 0;
	var run = new Function( 'require', 'checkValue', 'checkText', addChecks( code ) );

	run( require, checkValue, checkText );
	t.ok( count > 0, 'has examples' );
	t.strictEqual( count, code.match( RE_EXPECTED ).length, 'checks every comment which shows a value' );

	/**
	* Checks a value.
	*
	* @private
	* @param {*} actual - actual value
	* @param {*} expected - expected value
	*/
	function checkValue( actual, expected ) {
		count += 1;
		t.deepEqual( actual, expected, 'returns ' + JSON.stringify( expected ) );
	}

	/**
	* Checks the text which `console.log` prints for a value.
	*
	* @private
	* @param {*} actual - actual value
	* @param {string} expected - expected text
	*/
	function checkText( actual, expected ) {
		count += 1;
		t.strictEqual( format( actual ), expected, 'prints ' + expected );
	}
}


// TESTS //

tape( 'readme: every JavaScript example gives the value shown in its comment', function test( t ) {
	runExamples( t, readmeCode() );
	t.end();
});

tape( 'readme: the TypeScript example is the one which `npm run test:types` checks', function test( t ) {
	t.strictEqual( readFile( './../README.md' ).match( RE_TYPESCRIPT )[ 1 ], readFile( './../docs/types/readme.ts' ), 'is the same code' );
	t.end();
});

tape( 'examples: `examples/index.js` prints the values shown in its comments', function test( t ) {
	runExamples( t, readFile( './../examples/index.js' ) );
	t.end();
});
