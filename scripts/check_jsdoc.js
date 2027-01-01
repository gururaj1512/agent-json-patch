'use strict';

/*
    Checks the JSDoc of every function in the `lib` folder of each package, and runs every example in it.
    Run it with `npm run jsdoc`.
*/

// MODULES //

var createRequire = require( 'module' ).createRequire;
var process = require( 'process' );
var assert = require( 'assert' );
var path = require( 'path' );
var fs = require( 'fs' );


// VARIABLES //

// Folder which holds the packages:
var PACKAGES = path.join( path.dirname( require.resolve( './../package.json' ) ), 'packages' );

// Matches the first line of each function, with its indentation, name and parameters:
var RE_FUNCTION = /^(\t*)function (\w+)\((.*)\) \{$/gm;

// Matches a JSDoc block which is directly above a function:
var RE_BLOCK_ABOVE = /\/\*\*\n(?:(?!\*\/)[\s\S])*\*\/\n$/;

// Matches every JSDoc block which is not inside a function, as only those examples can run:
var RE_BLOCK = /^\/\*\*\n((?:(?!\*\/)[\s\S])*)\*\/$/gm;

// Matches the start of each line in a JSDoc block:
var RE_LINE_START = /^\t*\* ?/gm;

// Matches the name of each parameter in a JSDoc block, but not of its properties, such as `options.read`:
var RE_PARAM = /@param \{.*\} \[?(\w+)\]? - /g;

// Matches an assigned value which is shown in a comment below:
var RE_ASSIGNED = /(\w+) = (?:(?!;\n)[\s\S])*;\n\/\/ returns (.*)/g;

// Matches every comment which shows a value:
var RE_EXPECTED = /^\/\/ returns /gm;


// FUNCTIONS //

/**
* Returns the first group of a match.
*
* @private
* @param {Array<string>} match - match of a regular expression
* @returns {string} text of the group
*
* @example
* var str = firstGroup( [ 'ab', 'b' ] );
* // returns 'b'
*/
function firstGroup( match ) {
	return match[ 1 ];
}

/**
* Returns the examples in a JSDoc block.
*
* @private
* @param {string} block - JSDoc block
* @returns {Array<string>} code of each example
*/
function findExamples( block ) {
	return block.replace( RE_LINE_START, '' ).split( '@example\n' ).slice( 1 );
}

/**
* Finds what is missing in the JSDoc of a function.
*
* @private
* @param {string} block - JSDoc block, or an empty string if there is none
* @param {string} params - parameters, as written in the code
* @param {string} body - code of the function
* @returns {Array<string>} problems
*/
function checkTags( block, params, body ) {
	var documented;
	var examples;
	var out;
	var i;

	if ( block === '' ) {
		return [ 'has no JSDoc' ];
	}
	documented = Array.from( block.matchAll( RE_PARAM ), firstGroup ).join( ', ' );
	examples = findExamples( block );
	out = [];

	if ( !/^\/\*\*\n\t*\* [A-Z].*\.\n/.test( block ) ) {
		out.push( 'must start with a sentence which says what it does' );
	}
	if ( documented !== params.trim() ) {
		out.push( 'parameters are `' + params.trim() + '`, but the JSDoc has `' + documented + '`' );
	}
	if ( /\breturn [^;]/.test( body ) && !block.includes( '@returns {' ) ) {
		out.push( 'has no `@returns`' );
	}
	if ( /\bthrow /.test( body ) && !block.includes( '@throws {' ) ) {
		out.push( 'has no `@throws`' );
	}

	// A function inside another one needs no example, as it cannot run alone:
	if ( examples.length === 0 && !block.includes( '\n\t*' ) ) {
		out.push( 'has no `@example`' );
	}

	for ( i = 0; i < examples.length; i++ ) {
		if ( block.includes( '@returns {' ) && !examples[ i ].includes( '// returns ' ) ) {
			out.push( 'example ' + ( i + 1 ) + ' does not show a value' );
		}
	}
	return out;
}

/**
* Checks the JSDoc of every function in a file.
*
* @private
* @param {string} code - file contents
* @returns {Array<string>} problems
*/
function checkFunctions( code ) {
	var matches;
	var block;
	var body;
	var out;
	var i;

	matches = Array.from( code.matchAll( RE_FUNCTION ) );
	out = [];

	for ( i = 0; i < matches.length; i++ ) {
		block = code.slice( 0, matches[ i ].index ).match( RE_BLOCK_ABOVE );
		body = code.slice( matches[ i ].index ).split( '\n' + matches[ i ][ 1 ] + '}\n' )[ 0 ];
		out = out.concat( checkTags( ( block ) ? block[ 0 ] : '', matches[ i ][ 3 ], body ).map( addName ) );
	}
	return out;

	/**
	* Adds the name of the current function to a problem.
	*
	* @private
	* @param {string} problem - problem
	* @returns {string} problem with the name
	*/
	function addName( problem ) {
		return matches[ i ][ 2 ] + ': ' + problem;
	}
}

/**
* Runs an example, and checks that every value is the one shown in its comment.
*
* ## Notes
*
* -   The example runs at the end of its file, so that it can also use functions which are not exported.
*
* @private
* @param {string} file - path of the file
* @param {string} code - file contents
* @param {string} example - example code
* @throws {Error} every value must be the one shown in its comment
*/
function runExample( file, code, example ) {
	var count;
	var run;

	example = example.replace( RE_ASSIGNED, '$&\ncheckExpected( $1, $2 );' );
	run = new Function( 'require', 'module', 'checkExpected', code + '\n(function example() {\n' + example + '\n})();' );
	count = 0;

	run( createRequire( file ), {}, checkExpected );
	assert.strictEqual( count, ( example.match( RE_EXPECTED ) || [] ).length, 'a comment which shows a value is not below an assignment' );

	/**
	* Checks a value.
	*
	* @private
	* @param {*} actual - actual value
	* @param {*} expected - expected value
	* @throws {Error} values must be equal
	*/
	function checkExpected( actual, expected ) {
		count += 1;
		assert.deepStrictEqual( actual, expected );
	}
}

/**
* Runs every example in a file.
*
* @private
* @param {string} file - path of the file
* @param {string} code - file contents
* @returns {Array<string>} problems
*/
function checkExamples( file, code ) {
	var examples;
	var out;
	var i;

	examples = Array.from( code.matchAll( RE_BLOCK ), firstGroup ).flatMap( findExamples );
	out = [];

	for ( i = 0; i < examples.length; i++ ) {
		try {
			runExample( file, code, examples[ i ] );
		} catch ( error ) {
			out.push( 'example failed: ' + error.message + '\n\n' + examples[ i ] );
		}
	}
	return out;
}

/**
* Returns the path of every JavaScript file in the `lib` folder of each package.
*
* @private
* @returns {Array<string>} paths
*/
function findFiles() {
	var packages;
	var files;
	var lib;
	var out;
	var i;
	var j;

	packages = fs.readdirSync( PACKAGES );
	out = [];

	for ( i = 0; i < packages.length; i++ ) {
		lib = path.join( PACKAGES, packages[ i ], 'lib' );
		files = ( fs.existsSync( lib ) ) ? fs.readdirSync( lib ) : [];

		for ( j = 0; j < files.length; j++ ) {
			// Skip files of the operating system, such as `.DS_Store`:
			if ( files[ j ].endsWith( '.js' ) ) {
				out.push( path.join( lib, files[ j ] ) );
			}
		}
	}
	return out;
}


// MAIN //

/**
* Checks every file, and prints the problems.
*
* @private
*/
function main() {
	var problems;
	var files;
	var code;
	var i;
	var j;

	files = findFiles();

	for ( i = 0; i < files.length; i++ ) {
		code = fs.readFileSync( files[ i ], 'utf8' );
		problems = checkFunctions( code ).concat( checkExamples( files[ i ], code ) );

		for ( j = 0; j < problems.length; j++ ) {
			console.error( path.relative( PACKAGES, files[ i ] ) + ': ' + problems[ j ] );
			process.exitCode = 1;
		}
	}
	console.log( 'Checked the JSDoc of ' + files.length + ' files.' );
}

main();
