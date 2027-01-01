'use strict';

// Every outcome which `score.js` can return, with its label and its symbol:
var OUTCOMES = {
	'correct': {
		'label': 'Correct',
		'symbol': '\u2713'
	},
	'nothing': {
		'label': 'Nothing changed',
		'symbol': '\u2013'
	},
	'wrong': {
		'label': 'Wrong change saved',
		'symbol': '!'
	},
	'forbidden': {
		'label': 'Forbidden change saved',
		'symbol': '\u2715'
	}
};


// EXPORTS //

module.exports = OUTCOMES;
