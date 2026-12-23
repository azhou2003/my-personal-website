const dateFormat = new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'});
export const formatDate = (date:string) => dateFormat.format(new Date(date));
