'use strict';

// MODULES //

var format = require( 'util' ).format;
var tape = require( 'tape' );
var fs = require( 'fs' );
var formatErrors = require( 'agent-json-patch' ).formatErrors;
var createView = require( 'agent-json-patch' ).createView;
var safeApply = require( 'agent-json-patch' ).safeApply;


// VARIABLES //

var README = fs.readFileSync( require.resolve( './../README.md' ), 'utf8' );

// Matches each JavaScript code block:
var RE_CODE_BLOCK = /^```js\n([\s\S]*?)^```$/gm;

// Matches the line break before a heading of level 2 or 3:
var RE_HEADING = /\n(?=###? )/;

// Matches the TypeScript code block:
var RE_TYPESCRIPT = /^```typescript\n([\s\S]*?)^```$/m;

// Matches every comment which shows an expected value:
var RE_EXPECTED = /\/[/*] (?:=>|returns)/g;

// Matches a printed value which is shown in a comment below, over several lines or as text on one line:
var RE_PRINTED_VALUE = /console\.log\( (.*) \);\n\s*\/\* =>\n([\s\S]*?)\*\//g;
var RE_PRINTED_TEXT = /console\.log\( (.*) \);\n\s*\/\/ => (.*)/g;

// Matches an assigned value which is shown in a comment below:
var RE_ASSIGNED = /const (\w+) = .*\n\/\* returns\n([\s\S]*?)\*\//g;

// Every section with JavaScript code. The tests below must run each one:
var QUICK_START = [
	'### 1. Say what the model may do',
	'### 2. Show the model its view',
	'### 3. Apply the patch of the model',
	'### 4. Tell the model what was wrong'
];
var GUIDE = [
	'### Lists with IDs',
	'### Your own rules',
	'### Let the model try again',
	'### Version check',
	'### Undo'
];


// FUNCTIONS //

/**
* Creates an item.
*
* @private
* @param {string} id - ID
* @param {NonNegativeInteger} qty - quantity
* @returns {Object} item
*/
function item( id, qty ) {
	return {
		'id': id,
		'qty': qty
	};
}

/**
* Returns the state which the examples use.
*
* @private
* @returns {Object} state
*/
function createState() {
	return {
		'cart': {
			'items': [ item( 'milk', 1 ), item( 'bread', 2 ), item( 'eggs', 6 ) ]
		},
		'user': {
			'role': 'customer'
		}
	};
}

/**
* Returns a section of the README.
*
* @private
* @param {string} heading - heading of the section, such as `### Undo`
* @returns {string} text from this heading to the next one
*/
function getSection( heading ) {
	return README.split( RE_HEADING ).find( isSection );

	function isSection( section ) {
		return section.startsWith( heading + '\n' );
	}
}

/**
* Returns the JavaScript code of a section.
*
* @private
* @param {string} heading - heading of the section
* @returns {string} code
*/
function getCode( heading ) {
	var blocks = Array.from( getSection( heading ).matchAll( RE_CODE_BLOCK ) );
	return blocks.map( onBlock ).join( '\n' );

	/**
	* Returns the code of a block.
	*
	* @private
	* @param {Array<string>} match - match of a regular expression
	* @returns {string} code
	*/
	function onBlock( match ) {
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
* @param {Object} globals - variables which the code uses, but does not define
* @param {string} result - code of the value to return
* @returns {*} value
*/
function runCode( t, code, globals, result ) {
	var expected;
	var values;
	var names;
	var count;
	var out;
	var run;

	expected = code.match( RE_EXPECTED ) || [];
	names = Object.keys( globals );
	values = Object.values( globals );
	count = 0;

	run = Function.apply( null, [ 'require', 'checkValue', 'checkText' ].concat( names, addChecks( code ) + '\nreturn ' + result + ';' ) );
	out = run.apply( null, [ require, checkValue, checkText ].concat( values ) );

	t.strictEqual( count, expected.length, 'checks every comment which shows a value' );
	return out;

	/**
	* Checks a value.
	*
	* @private
	* @param {*} actual - actual value
	* @param {*} expected - expected value
	*/
	function checkValue( actual, expected ) {
		count += 1;
		t.deepEqual( actual, expected, 'returns the value in the comment' );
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

/**
* Runs the quick start, as later sections use its variables.
*
* @private
* @param {Object} t - test object
* @returns {Object} variables of the quick start, which the guide uses
*/
function runQuickStart( t ) {
	return runCode( t, QUICK_START.map( getCode ).join( '\n' ), {}, '{ createView, formatErrors, safeApply, state, policy, patch, result, rejected }' );
}

/**
* Runs the code of a section of the guide.
*
* @private
* @param {Object} t - test object
* @param {string} heading - heading of the section
* @param {Object} globals - variables which the code uses, but does not define
* @param {string} result - code of the value to return
* @returns {*} value
*/
function runSection( t, heading, globals, result ) {
	return runCode( t, getCode( heading ), globals, result );
}


// TESTS //

tape( 'readme: every section with code has a test', function test( t ) {
	var actual = README.split( RE_HEADING ).filter( hasCode ).map( getHeading );
	t.deepEqual( actual, QUICK_START.concat( GUIDE ), 'has the expected sections' );
	t.end();

	function hasCode( section ) {
		return section.includes( '\n```js\n' );
	}

	function getHeading( section ) {
		return section.split( '\n' )[ 0 ];
	}
});

tape( 'readme: quick start', function test( t ) {
	var out = runQuickStart( t );
	t.strictEqual( out.createView, createView, 'uses `createView` of this package' );
	t.strictEqual( out.safeApply, safeApply, 'uses `safeApply` of this package' );
	t.deepEqual( out.state, createState(), 'does not change the state' );
	t.deepEqual( out.rejected.errors, [
		{
			'code': 'WRITE_DENIED',
			'operation': 1,
			'path': '/user/role',
			'message': 'you may not write to this path. Allowed: /cart/items/**'
		}
	], 'the error has every field which the API section describes' );
	t.end();
});

tape( 'readme: lists with IDs', function test( t ) {
	var result;
	var patch;
	var out;

	out = runSection( t, '### Lists with IDs', runQuickStart( t ), '{ shop, arrayKeys, added }' );
	t.deepEqual( out.added.state.cart.items, createState().cart.items.concat( item( 'rice', 1 ) ), 'adds the item to the end' );

	patch = [
		{
			'op': 'replace',
			'path': '/orders/o1/items/milk/qty',
			'value': 2
		}
	];
	result = safeApply( out.shop, patch, {
		'write': [ '/orders/**' ],
		'arrayKeys': out.arrayKeys
	});
	t.strictEqual( result.state.orders[ 0 ].items[ 0 ].qty, 2, 'the model can use the path in the comment' );
	t.end();
});

tape( 'readme: your own rules', function test( t ) {
	var globals;
	var schema;
	var out;

	// Returns the same as a Zod schema for a wrong quantity:
	schema = {
		'safeParse': function safeParse( next ) {
			t.strictEqual( next.cart.items[ 1 ].qty, 12, 'the schema gets the new state' );
			return {
				'success': false,
				'error': {
					'issues': [
						{
							'path': [ 'cart', 'items', 1, 'a/b~' ],
							'message': 'is wrong'
						}
					]
				}
			};
		}
	};
	globals = runQuickStart( t );
	out = runSection( t, '### Your own rules', Object.assign( {}, globals, {
		'StateSchema': schema
	}), '{ invalid, validate, validateWithZod }' );

	t.deepEqual( out.validate( globals.state ), [], 'the first validator accepts the old state' );
	t.deepEqual( out.invalid.errors, [
		{
			'code': 'VALIDATION_FAILED',
			'operation': null,
			'path': '/cart/items/eggs/qty',
			'message': 'must be a whole number'
		}
	], 'the error has an ID instead of a position' );

	t.deepEqual( safeApply( globals.state, globals.patch, Object.assign( {}, globals.policy, {
		'validate': out.validateWithZod
	}) ).errors, [
		{
			'code': 'VALIDATION_FAILED',
			'operation': null,
			'path': '/cart/items/eggs/a~1b~0',
			'message': 'is wrong'
		}
	], 'returns the problem from the schema' );
	t.end();
});

tape( 'readme: let the model try again', function test( t ) {
	var feedbacks;
	var globals;
	var version;
	var patches;
	var edit;

	globals = runQuickStart( t );
	patches = [
		[],
		[
			globals.patch[ 0 ],
			{
				'op': 'replace',
				'path': '/user/role',
				'value': 'admin'
			}
		],
		globals.patch
	];
	feedbacks = [];
	version = 0;

	edit = runSection( t, '### Let the model try again', Object.assign( {}, globals, {
		'load': load,
		'askModel': askModel
	}), 'editWithAgent' );

	edit( 'Buy more eggs' ).then( onResult, t.end );

	function load() {
		// The state changes once, during the first call of the model:
		version = Math.min( version + 1, 2 );
		return Promise.resolve({
			'state': globals.state,
			'version': version
		});
	}

	function askModel( view, request, feedback ) {
		feedbacks.push( feedback );
		return Promise.resolve( patches[ feedbacks.length - 1 ] );
	}

	function onResult( result ) {
		t.strictEqual( feedbacks.length, 3, 'needs three attempts' );
		t.ok( feedbacks[ 1 ].startsWith( 'the state changed' ), 'the first patch is too late' );
		t.strictEqual( feedbacks[ 2 ], formatErrors( globals.rejected.errors ), 'the second patch gives the feedback in the quick start' );
		t.deepEqual( result.state, globals.result.state, 'the third patch works' );
		t.end();
	}
});

tape( 'readme: version check', function test( t ) {
	runSection( t, '### Version check', runQuickStart( t ), 'null' );
	t.end();
});

tape( 'readme: undo', function test( t ) {
	var globals = runQuickStart( t );
	var undone = runSection( t, '### Undo', globals, 'undone' );

	t.deepEqual( undone.document, globals.state, 'the undo patch works' );
	t.end();
});

tape( 'readme: the TypeScript example is the one which `npm run test:types` checks', function test( t ) {
	var code = fs.readFileSync( require.resolve( './../docs/types/readme.ts' ), 'utf8' );
	t.strictEqual( README.match( RE_TYPESCRIPT )[ 1 ], code, 'is the same code' );
	t.end();
});

tape( 'examples: `examples/index.js` prints the values shown in its comments', function test( t ) {
	runCode( t, fs.readFileSync( require.resolve( './../examples/index.js' ), 'utf8' ), {}, 'null' );
	t.end();
});
