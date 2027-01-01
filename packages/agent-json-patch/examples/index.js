'use strict';

var formatErrors = require( './../lib' ).formatErrors;
var createView = require( './../lib' ).createView;
var safeApply = require( './../lib' ).safeApply;
var apply = require( 'atomic-json-patch' ).apply;

var state = {
	'cart': {
		'items': [
			{
				'id': 'milk',
				'qty': 1
			},
			{
				'id': 'eggs',
				'qty': 6
			}
		]
	},
	'user': {
		'role': 'customer'
	}
};
var options = {
	'read': [ '/cart/**' ],
	'write': [ '/cart/items/**' ],
	'arrayKeys': {
		'/cart/items': 'id'
	},
	'validate': validate
};
var patch;

// Returns a problem for each quantity which is not a whole number:
function validate( next ) {
	var problems = [];
	var items = next.cart.items;
	var i;

	for ( i = 0; i < items.length; i++ ) {
		if ( !Number.isInteger( items[ i ].qty ) ) {
			problems.push({
				'path': '/cart/items/' + i + '/qty',
				'message': 'must be a whole number'
			});
		}
	}
	return problems;
}

// Create the JSON which the model may see. It has no `user`, and IDs instead of positions:
console.log( createView( state, options ).cart.items );
/* =>
	{
		'milk': {
			'id': 'milk',
			'qty': 1
		},
		'eggs': {
			'id': 'eggs',
			'qty': 6
		}
	}
*/

// Apply a patch from the model. The first operation does not move the second one to another item:
patch = [
	{
		'op': 'remove',
		'path': '/cart/items/milk'
	},
	{
		'op': 'replace',
		'path': '/cart/items/eggs/qty',
		'value': 12
	}
];
var result = safeApply( state, patch, options );
console.log( result.state.cart.items );
// => [ { id: 'eggs', qty: 12 } ]

// Undo it. The undo patch has positions, so it works with any JSON Patch library:
console.log( apply( result.state, result.undo ).document.cart.items );
// => [ { id: 'milk', qty: 1 }, { id: 'eggs', qty: 6 } ]

// A path which is not allowed gives an error, and nothing is applied:
patch = [
	{
		'op': 'replace',
		'path': '/user/role',
		'value': 'admin'
	}
];
result = safeApply( state, patch, options );
console.log( result.ok );
// => false

// Write the errors as text for the model:
console.log( formatErrors( result.errors ) );
// => Operation 0 (/user/role): you may not write to this path. Allowed: /cart/items/**

// A problem from `validate` has the ID of the item instead of its position:
patch = [
	{
		'op': 'replace',
		'path': '/cart/items/eggs/qty',
		'value': 'lots'
	}
];
result = safeApply( state, patch, options );
console.log( formatErrors( result.errors ) );
// => /cart/items/eggs/qty: must be a whole number
