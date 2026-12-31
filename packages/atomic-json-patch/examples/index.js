'use strict';

var formatPointer = require( './../lib' ).formatPointer;
var parsePointer = require( './../lib' ).parsePointer;
var getValue = require( './../lib' ).getValue;
var apply = require( './../lib' ).apply;

var document = {
	'title': 'Chart',
	'tags': [ 'draft', 'sales' ]
};
var patch = [
	{
		'op': 'replace',
		'path': '/title',
		'value': 'Sales chart'
	},
	{
		'op': 'remove',
		'path': '/tags/0'
	}
];

// Apply a patch:
var result = apply( document, patch );
console.log( result.document );
// => { title: 'Sales chart', tags: [ 'sales' ] }

// Read one value:
console.log( getValue( result.document, '/tags/0' ) );
// => sales

// Undo it:
console.log( apply( result.document, result.undo ).document );
// => { title: 'Chart', tags: [ 'draft', 'sales' ] }

// If an operation fails, nothing is applied:
patch.push( {
	'op': 'remove',
	'path': '/author'
});
result = apply( document, patch );
console.log( result.errors[ 0 ].code + ' in operation ' + result.errors[ 0 ].operation + ': ' + result.errors[ 0 ].message );
// => NOT_FOUND in operation 2: path does not exist

// Split a pointer into its parts. `~1` stands for `/`, and `~0` stands for `~`:
console.log( parsePointer( '/files/src~1index.js/size' ) );
// => [ 'files', 'src/index.js', 'size' ]

// An empty pointer refers to the whole document:
console.log( parsePointer( '' ) );
// => []

// An invalid pointer throws an error which explains the problem:
try {
	parsePointer( 'files/0' );
} catch ( error ) {
	console.log( error.code + ': ' + error.message );
	// => INVALID_POINTER: pointer must be empty or start with `/`
}

// Join the parts again:
console.log( formatPointer( [ 'files', 'src/index.js', 'size' ] ) );
// => /files/src~1index.js/size
